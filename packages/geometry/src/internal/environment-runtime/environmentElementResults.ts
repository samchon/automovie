import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentPassage,
  IAutoMovieModel,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placedExtent } from "../family/placedExtent";
import { weldDistance } from "../mesh-topology/weldDistance";
import { detachModelData } from "../model-runtime/detachModelData";
import { restExtent } from "../model-runtime/restExtent";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathValue } from "../path-tree/pathValue";
import { preparePhysicalShapeBoundsFromFrame } from "../physical-bounds/preparePhysicalShapeBoundsFromFrame";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import { planeHeight } from "../surface-ground/planeHeight";
import { ENVIRONMENT_KINDS } from "./ENVIRONMENT_KINDS";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IVisualFinish } from "./IVisualFinish";
import type { IEntryFinding } from "./IEntryFinding";
import { bindChildLayout } from "./bindChildLayout";
import { canShareChildLayout } from "./canShareChildLayout";
import { checkPlacementSpans } from "./checkPlacementSpans";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { environmentLocalKey } from "./environmentLocalKey";
import { environmentMaterial } from "./environmentMaterial";
import { environmentShape } from "./environmentShape";
import { prepareGroundShapes } from "./prepareGroundShapes";
import { includeSpacePaths } from "./includeSpacePaths";
import { installationKey } from "./installationKey";
import { isUprightFrame } from "./isUprightFrame";
import { layPassage } from "./layPassage";
import { mapEnvironmentFixtures } from "./mapEnvironmentFixtures";
import { passageEnds } from "./passageEnds";
import { passageFrame } from "./passageFrame";
import { placedFrameKey } from "./placedFrameKey";
import { prepareModelBoxes } from "./prepareModelBoxes";
import { selectLightSets } from "./selectLightSets";
import { prepareOverlapIndex } from "./prepareOverlapIndex";
import { stationPathKey } from "./stationPathKey";

/**
 * Element-granularity incremental environment lowering supporting D14 (#8793) and
 * #7809 GV32: isolates per-entry frame resolution, local geometry lowering,
 * finish-only appearance updates, used child-space rigid transforms, and spatial
 * overlap indexing without adding an external store.
 */
export namespace environmentElementResults {
  /** Counters recording exactly which work ran during one compile or edit step. */
  export interface IWorkCounts {
    framesEvaluated: number;
    elementsLowered: number;
    childSpacesLowered: number;
    collisionsEvaluated: number;
    supportsEvaluated: number;
    routesEvaluated: number;
    appearancesEvaluated: number;
    overlapCandidatesChecked: number;
  }

  /** One element's cached local products separated into structural geometry vs finish appearance. */
  interface ICachedElement {
    readonly id: string;
    readonly structuralKey: string;
    readonly appearanceKey: IVisualFinish | null;
    readonly frameKey: IAutoMovieRigidTransform | string;
    readonly parentAnchorPath: readonly [string, ...string[]] | null;
    readonly frame: IAutoMovieRigidTransform;
    readonly isWorldState?: boolean;
    readonly failed: boolean;
    readonly localState: IEnvironmentState;
    /** Own findings by step. Those met on the way to its place belong to the request. */
    readonly findings: readonly IEntryFinding[];
    readonly worldState: IEnvironmentState;
    readonly worldPlacements: readonly IAutoMovieEnvironment.IPlacement[];
    readonly worldAnchors: readonly IAutoMovieEnvironmentAnchor[];
    readonly worldCollisions: readonly IAutoMovieEnvironmentCollisionShape[];
    readonly worldDrawings: IEnvironmentState["drawings"];
    readonly worldPatches: IEnvironmentState["patches"];
    readonly worldSpaces: readonly IAutoMovieEnvironment.ISpace[];
    readonly worldPortals: IEnvironmentState["portals"];
    readonly worldLinks: IEnvironmentState["links"];
  }

  /** One cached child-space local layout reused across pure root-frame moves. */
  interface ICachedChild {
    readonly pathKey: string;
    readonly path: readonly string[];
    /** No declaration-only key can identify a provider callback or a sampled posture. */
    readonly contentKey: string | null;
    /** Physical inputs of a child whose generated drawings have one finish owner. */
    readonly paintKey?: string;
    readonly frameKey: IAutoMovieRigidTransform;
    readonly frame: IAutoMovieRigidTransform;
    /** True when `localState` was lowered already at `frame` and must not be rigidly reprojected. */
    readonly isWorldState: boolean;
    /** A fault-free local definition whose occurrence references can all be rebound. */
    readonly shareable: boolean;
    readonly localState: IEnvironmentState;
    readonly localFaults: readonly EnvironmentFault[];
    readonly worldState: IEnvironmentState;
    readonly worldPlacements: readonly IAutoMovieEnvironment.IPlacement[];
    readonly worldAnchors: readonly IAutoMovieEnvironmentAnchor[];
    readonly worldCollisions: readonly IAutoMovieEnvironmentCollisionShape[];
    readonly worldDrawings: IEnvironmentState["drawings"];
    readonly worldPatches: IEnvironmentState["patches"];
    readonly worldSpaces: readonly IAutoMovieEnvironment.ISpace[];
    readonly worldPortals: IEnvironmentState["portals"];
    readonly worldLinks: IEnvironmentState["links"];
  }

  /** Immutable snapshot produced by one incremental evaluation, carrying no external store. */
  export interface ISnapshot {
    readonly sourceId: string;
    readonly placements: readonly IAutoMovieEnvironment.IPlacement[];
    readonly spaces: readonly IAutoMovieEnvironment.ISpace[];
    readonly anchors: readonly IAutoMovieEnvironmentAnchor[];
    readonly collisions: readonly IAutoMovieEnvironmentCollisionShape[];
    readonly drawings: readonly IEnvironmentState["drawings"][number][];
    readonly patches: readonly IEnvironmentState["patches"][number][];
    readonly portals: readonly IEnvironmentState["portals"][number][];
    readonly links: readonly IEnvironmentState["links"][number][];
    readonly tracks: IEnvironmentState["tracks"];
    readonly mechanism: IEnvironmentState["mechanism"];
    readonly state: IEnvironmentState;
    readonly faults: readonly EnvironmentFault[];
    readonly counts: IWorkCounts;
    /** Query overlapping element placements strictly through the spatial index. */
    readonly overlapsOf: (placementId: string) => readonly string[];
    /** A retained full layout shares lookup work while each evaluation owns its counters. */
    readonly overlapIndex: ReturnType<typeof prepareOverlapIndex>;
    /** Internal previous-step element tables for pure incremental next-step lowering. */
    readonly elements: ReadonlyMap<string, ICachedElement>;
    readonly children: ReadonlyMap<string, ICachedChild>;
    /** Null for incremental layouts. Full layouts with live providers have no reusable key. */
    readonly fullKey: string | null | undefined;
  }

  /** A first joint sample can reuse the other entries of this rest layout. */
  export function separatesPoses(input: IEnvironmentInput): boolean {
    if (usesProvider(input)) return false;
    if (input.layouts?.length && !hasAmbiguousNames(input) &&
      input.layouts.some(prepareIndependentChild(input))) return true;
    return input.source.entries.length > 1 && !requiresFullLayoutFallback(input);
  }

  /**
   * Lower an environment incrementally from an optional previous snapshot, returning
   * the full assembled products, exact ordered findings, and work counts.
   *
   * When `previous` is omitted, lowers from scratch (cold oracle).
   */
  export function evaluate(
    input: IEnvironmentInput,
    digest: (value: unknown) => string,
    previous?: ISnapshot,
  ): ISnapshot {
    // Every occurrence ID, including those inside a retained child, belongs to this root.
    if (previous?.sourceId !== input.source.id) previous = undefined;
    const counts: IWorkCounts = {
      framesEvaluated: 0,
      elementsLowered: 0,
      childSpacesLowered: 0,
      collisionsEvaluated: 0,
      supportsEvaluated: 0,
      routesEvaluated: 0,
      appearancesEvaluated: 0,
      overlapCandidatesChecked: 0,
    };

    const rootFrameFaults: EnvironmentFault[] = [];
    const rootFrame: IAutoMovieRigidTransform = unitFrame(
      input.source.frame ? { position: { ...input.source.frame.position }, rotation: { ...input.source.frame.rotation } }
        : environmentFrame(),
      ["frame", "rotation"],
      (fault) => { rootFrameFaults.push(fault); },
    );
    const rootWorld = prepareCompose(rootFrame);
    // Repeated occurrences share a definition for this request only. World
    // frames, findings and projected placements remain occurrence-specific.
    const signatures = new Map<IEnvironmentInput, { readonly id: string; readonly key: string }>();
    const paintKeys = new Map<string, string>();
    let definitions: Map<string, ICachedChild> | undefined;

    // Preserve complete production `environmentLayout` for inputs that use top-level parts, ways,
    // couplings, connected furnishings, or props (guaranteeing exact tracks, mechanism, sites and
    // duplicate-path fault parity).
    const entryPoses: EntryPoses | undefined = input.postures?.size ? new Map() : undefined;
    if (requiresFullLayoutFallback(input, entryPoses)) {
      const fullKey = usesProvider(input) ? undefined : environmentLocalKey(serializeFullInput(input));
      if (fullKey !== undefined && previous?.fullKey === fullKey) {
        return { ...previous, counts, overlapsOf: previous.overlapIndex.bind(null, counts) };
      }
      // The complete layout joins what the parent holds. A child that takes no part
      // in it keeps its own result, whichever edit asked for the join.
      const prepared = new Map<IEnvironmentInput.ILayout, environmentLayout.IPrepared>();
      const kept = new Map<string, ICachedChild>();
      const reused = { collisions: 0, supports: 0, routes: 0, appearances: 0 };
      const independent = prepareIndependentChild(input);
      if (input.layouts?.length && !hasAmbiguousNames(input)) for (const layoutSpec of input.layouts) {
        if (!independent(layoutSpec)) continue;
        const { cached, frameFaults } = lowerChild(layoutSpec);
        const state = localChildState(cached);
        prepared.set(layoutSpec, { state, faults: [...frameFaults, ...cached.localFaults] });
        kept.set(cached.pathKey, cached);
        reused.collisions += state.collisions.length;
        reused.supports += state.patches.length;
        reused.routes += state.links.length;
        reused.appearances += state.drawings.length;
      }
      const faults: EnvironmentFault[] = [];
      const fullState: IEnvironmentState = environmentLayout(input, digest, (fault) => {
        faults.push(fault);
      }, false, undefined, prepared);
      counts.framesEvaluated += input.source.entries.length + (input.parts?.length ?? 0) +
        (input.ways?.length ?? 0) + (input.layouts?.length ?? 0) - prepared.size;
      counts.elementsLowered = input.source.entries.length;
      counts.childSpacesLowered += (input.layouts?.length ?? 0) - prepared.size;
      counts.collisionsEvaluated += fullState.collisions.length - reused.collisions;
      counts.supportsEvaluated += fullState.patches.length - reused.supports;
      counts.routesEvaluated += fullState.links.length - reused.routes;
      counts.appearancesEvaluated += fullState.drawings.length - reused.appearances;
      return buildSnapshotFromFullState(input.source.id, fullState, faults, counts, fullKey, kept);
    }

    /** What the frame of the place and the names of its entries are found with, before any child. */
    const rootFaults: EnvironmentFault[] = [...rootFrameFaults];
    const layerFrame: IAutoMovieRigidTransform | undefined = isUprightFrame(rootFrame)
      ? undefined
      : rootFrame;

    // 1. Child space layouts: reuse local room/wall/route layout when only the child's root frame moved.
    const nextChildren = new Map<string, ICachedChild>();
    const childIterations = new Map<string, readonly number[]>();
    const childAnchorMap = new Map<string, IAutoMovieRigidTransform>();
    const orderedChildFaults: EnvironmentFault[] = [];
    for (const layoutSpec of input.layouts ?? []) {
      const { cached, frameFaults } = lowerChild(layoutSpec);
      if (layoutSpec.iterations?.length) childIterations.set(cached.pathKey, layoutSpec.iterations);
      nextChildren.set(cached.pathKey, cached);
      for (const anchor of cached.worldAnchors) {
        childAnchorMap.set(JSON.stringify(anchor.path), anchor.frame);
      }
      for (const fault of frameFaults) orderedChildFaults.push(fault);
      for (const fault of cached.localFaults) orderedChildFaults.push(fault);
    }

    /** Lower one child occurrence, or take what a previous or repeated one already holds. */
    function lowerChild(layoutSpec: IEnvironmentInput.ILayout): {
      readonly cached: ICachedChild;
      readonly frameFaults: readonly EnvironmentFault[];
    } {
      const pathKey: string = JSON.stringify(layoutSpec.path);
      const frameFaults: EnvironmentFault[] = [];
      const childWorldFrame: IAutoMovieRigidTransform = layoutSpec.frame
        ? unitFrame(rootWorld(layoutSpec.frame), ["space", ...layoutSpec.path, "layout", "frame", "rotation"],
            (fault) => { frameFaults.push(fault); })
        : rootFrame;
      const child: IEnvironmentInput = layoutSpec.input;
      const dynamic: boolean = Boolean(child.postures?.size) || usesProvider(child);
      const prior = previous?.children.get(pathKey);
      const frameKey: IAutoMovieRigidTransform = placedFrameKey(childWorldFrame, prior?.frameKey);
      // Bindings and draws have already been resolved under the occurrence ID.
      // Only that ID's resolver-added path is absent from a local definition.
      const id: string = layoutSpec.definitionId ?? child.source.id;
      const known = signatures.get(child);
      const contentKey: string = known?.id === id ? known.key :
        environmentLocalKey(serializeInputContent(child, id));
      if (!known) signatures.set(child, { id, key: contentKey });
      let retained = !dynamic && prior?.contentKey === contentKey && prior.localState.layout.id === child.source.id
        ? prior : undefined;
      let paintKey = retained?.paintKey;
      const only = child.source.entries.length === 1 ? child.source.entries[0] : undefined;
      if (!retained && !dynamic && !child.parts?.length && !child.layouts?.length && !child.ways?.length &&
        only && (only.content.type === "mass" || only.content.type === "building")) {
        const finish = readEnvironmentFinish(only.content);
        if (finish) {
          paintKey = paintKeys.get(contentKey);
          if (paintKey === undefined) {
            paintKey = environmentLocalKey({
              ...serializeInputContent(child, id),
              source: { ...stripFrame(child.source), id, entries: [
                { ...only, content: stripVisualFinish(only.content, finish) },
              ] },
            });
            paintKeys.set(contentKey, paintKey);
          }
          if (prior?.paintKey === paintKey && prior.localState.layout.id === child.source.id &&
              !prior.localFaults.length && !prior.isWorldState) {
            const drawings = recolorDrawings(prior.localState.drawings, finish, prior.localState.buildingFinish);
            counts.appearancesEvaluated += drawings.length;
            retained = {
              ...prior, contentKey, worldDrawings: drawings,
              worldState: { ...prior.worldState, drawings }, localState: { ...prior.localState, drawings },
            };
          }
        }
      }
      let cached: ICachedChild;
      if (retained?.frameKey === frameKey) {
        cached = retained;
      } else if (retained && !retained.isWorldState && canProjectChildRigidly(retained.localState, childWorldFrame)) {
        ++counts.framesEvaluated;
        cached = projectChildToWorld(
          pathKey, layoutSpec.path, contentKey, frameKey, childWorldFrame,
          retained.localState, retained.localFaults, retained.shareable, digest,
        );
      } else {
        ++counts.framesEvaluated;
        // Choose the same coordinate system as a cold build. An earlier tilted
        // frame cannot dictate the order of operations after a return to upright.
        const direct: boolean = dynamic || Boolean(child.parts?.length) ||
          Boolean(child.ways?.length) || Boolean(child.layouts?.length) ||
          child.source.entries.some(({ content }) => needsWorldFrame(content)) ||
          !isUprightFrame(childWorldFrame);
        // Index only on a path miss. A matching definition may occur later in
        // declaration order or have lost its old path altogether.
        if (!direct && !definitions && (previous?.children.size || (input.layouts?.length ?? 0) > 1)) {
          definitions = new Map();
          for (const candidate of previous?.children.values() ?? [])
            if (candidate.shareable && candidate.contentKey !== null)
              definitions.set(candidate.contentKey, candidate);
        }
        const shared = direct ? undefined : definitions?.get(contentKey);
        const faults: EnvironmentFault[] = [];
        let state: IEnvironmentState;
        if (shared) {
          state = bindChildLayout(
            shared.localState, qualifyId(input.source.id, shared.path), qualifyId(input.source.id, layoutSpec.path),
            child.source.id,
          );
        } else {
          ++counts.childSpacesLowered;
          state = environmentLayout(
            { ...child, source: { ...child.source, frame: direct ? childWorldFrame : environmentFrame() } },
            digest,
            (fault) => {
              faults.push(new EnvironmentFault(
                ["space", ...layoutSpec.path, "layout", ...fault.segments],
                fault.message, fault.feasible, fault.fix, fault.measured, fault.origin, fault.told,
              ));
            },
            false,
            { id: input.source.id, path: layoutSpec.path },
            undefined,
            undefined,
            !direct,
          );
          counts.collisionsEvaluated += state.collisions.length;
          counts.supportsEvaluated += state.patches.length;
          counts.routesEvaluated += state.links.length;
          counts.appearancesEvaluated += state.drawings.length;
        }
        // A diagnostic can contain a qualified label in its text or origin.
        // Lower such children independently to retain the original finding.
        const shareable: boolean = !!shared || (!direct && !faults.length && canShareChildLayout(child, state));
        cached = direct
          ? wrapChildWorldState(pathKey, layoutSpec.path, dynamic ? null : contentKey, frameKey, childWorldFrame, state, faults)
          : projectChildToWorld(pathKey, layoutSpec.path, shared?.contentKey ?? contentKey, frameKey,
              childWorldFrame, state, faults, shareable, digest);
        if (!shared && shareable) definitions?.set(contentKey, cached);
      }

      if (paintKey !== undefined && cached.paintKey !== paintKey) cached = { ...cached, paintKey };
      return { cached, frameFaults };
    }

    // 2. Top-level entries: mirror production environmentLayout two-phase resolution
    // (draft anchor/dependency resolution first, then declaration-ordered lowering/faults).
    const entryById = new Map<string, IEnvironmentInput["source"]["entries"][number]>();
    const declarationOrder: string[] = [];

    for (const entry of input.source.entries) {
      if (!entry.id.trim() || entryById.has(entry.id)) {
        rootFaults.push(new EnvironmentFault(["entries", entry.id], "Missing or duplicate entry id"));
        continue;
      }
      entryById.set(entry.id, entry);
      declarationOrder.push(entry.id);
    }

    const nextElements = new Map<string, ICachedElement>();
    const unavailable: ReadonlySet<string> | undefined =
      input.unavailable?.length ? new Set(input.unavailable) : undefined;
    const resolvedAnchors = new Map<string, IAutoMovieRigidTransform>(childAnchorMap);
    const anchorNamesByEntry = new Map<string, string[]>();
    const resolvedFixtures: IEnvironmentState["fixtures"] = { next: new Map() };
    const resolvedLandings = new Map<string, string>();
    // Child layouts own their local fixture paths. Qualify those paths only at the
    // boundary where the enclosing passage requests them.
    for (const child of nextChildren.values()) {
      for (const [key, spaceId] of child.localState.landings ?? [])
        resolvedLandings.set(key, spaceId);
      includeSpacePaths(resolvedFixtures, child.path, child.worldState.fixtures);
    }
    const failedOrigins = new Map<string, EnvironmentFault>();
    const drafted = new Set<string>();
    /**
     * The faults of each entry on its way to a place, and between them the entries that it
     * waits for. The cached ones are known before those are asked for, so their order is
     * restored once all are resolved.
     */
    type Trace = (EnvironmentFault | { readonly waits: string })[];
    const traces = new Map<string, Trace>();

    function attemptDraft<Value>(
      trace: Trace,
      segments: readonly (string | number)[],
      operation: () => Value,
    ): Value | undefined {
      try {
        return operation();
      } catch (error) {
        for (const fault of environmentFaults(error, segments)) trace.push(fault);
        return undefined;
      }
    }

    // Entries that wait for each other are laid out together, so none is still pending here.
    function resolveAnchor(path: readonly [string, ...string[]], trace: Trace): IAutoMovieRigidTransform {
      if (!path) throw new EnvironmentFault([], "Missing anchor path");
      const key: string = JSON.stringify(path);
      const targetId: string = path[0];
      if (entryById.has(targetId)) {
        trace.push({ waits: targetId });
        resolveEntry(targetId);
      }
      const known = resolvedAnchors.get(key);
      if (known) return known;
      const origin = failedOrigins.get(targetId);
      if (origin) {
        throw new EnvironmentFault(
          [],
          `Entry ${targetId} is left out`,
          undefined,
          undefined,
          undefined,
          origin,
        );
      }
      throw new EnvironmentFault(
        [],
        `Unknown anchor ${key}`,
        { kind: "alternatives", values: anchorNamesByEntry.get(targetId) ?? [] },
      );
    }

    function publishElementAnchors(
      id: string,
      anchors: readonly IAutoMovieEnvironmentAnchor[],
      landings?: ReadonlyMap<string, string>,
    ): void {
      let names = anchorNamesByEntry.get(id);
      if (!names) anchorNamesByEntry.set(id, names = []);
      for (const a of anchors) {
        resolvedAnchors.set(JSON.stringify(a.path), a.frame);
        names.push(a.path.join("/"));
      }
      if (landings) for (const [key, value] of landings) resolvedLandings.set(key, value);
    }

    /** Take one placed entry up as laid out, with what it met on the way to its place. */
    function settle(id: string, trace: Trace, placing: Trace, cached: ICachedElement): void {
      nextElements.set(id, cached);
      const fatal = cached.findings.find((finding) => finding.fatal);
      for (const finding of cached.findings)
        if (finding.step === "shape") trace.push(finding.fault);
      // An entry that has no shape never asks where it stands.
      if (fatal?.step !== "shape") {
        for (const row of placing) trace.push(row);
        for (const finding of cached.findings)
          if (finding.step === "place") trace.push(finding.fault);
      }
      if (fatal) {
        failedOrigins.set(id, fatal.fault);
        return;
      }
      publishElementAnchors(id, cached.worldAnchors, cached.localState.landings);
      includeSpacePaths(resolvedFixtures, [], cached.worldState.fixtures);
    }

    function resolveEntry(id: string): void {
      if (drafted.has(id)) return;
      const entry = entryById.get(id);
      if (!entry) return;
      drafted.add(id);
      anchorNamesByEntry.set(id, []);
      const trace: Trace = [];
      traces.set(id, trace);
      try {
        if (entry.type === "connect") {
          const at: readonly (string | number)[] = ["entries", id];
          const body = entry.content;
          const [startFrame, endFrame] = passageEnds(id, body, (path) => resolveAnchor(path, trace));
          const stops: (IAutoMovieVector3 | undefined)[] = (body.over ?? []).map((stop, i) =>
            attemptDraft(trace, [...at, "content", "over", i], () => resolveAnchor(stop.at, trace).position),
          );
          const ownFrame = passageFrame(startFrame.position, endFrame.position, stops, layerFrame);
          const ownAnchors: readonly IAutoMovieEnvironmentAnchor[] = [
            { path: [id], frame: ownFrame },
            { path: [id, "from"], frame: startFrame },
            { path: [id, "to"], frame: endFrame },
          ];
          publishElementAnchors(id, ownAnchors);

          const fromFixture = pathValue(resolvedFixtures, body.from) ?? null;
          const toFixture = pathValue(resolvedFixtures, body.to) ?? null;
          const fromClear = fromFixture?.stops === null
            ? [
                resolvedAnchors.get(JSON.stringify([...body.from, "clear", "left"])) ?? null,
                resolvedAnchors.get(JSON.stringify([...body.from, "clear", "right"])) ?? null,
                resolvedAnchors.get(JSON.stringify([...body.from, "clear", "head"])) ?? null,
              ]
            : null;
          const toClear = toFixture?.stops === null
            ? [
                resolvedAnchors.get(JSON.stringify([...body.to, "clear", "left"])) ?? null,
                resolvedAnchors.get(JSON.stringify([...body.to, "clear", "right"])) ?? null,
                resolvedAnchors.get(JSON.stringify([...body.to, "clear", "head"])) ?? null,
              ]
            : null;
          const fromLanding = resolvedLandings.get(qualifyId(input.source.id, body.from)) ?? null;
          const toLanding = resolvedLandings.get(qualifyId(input.source.id, body.to)) ?? null;

          const prev = previous?.elements.get(id);
          const finish = readEnvironmentFinish(body);
          const stopPositions = stops.map((s) => s ?? null);
          const structuralKey: string = environmentLocalKey({
            type: "connect",
            id,
            scope: input.scope,
            layerFrame: layerFrame ?? null,
            from: startFrame,
            to: endFrame,
            stops: stopPositions,
            fromFixture,
            toFixture,
            fromClear,
            toClear,
            fromLanding,
            toLanding,
            content: stripVisualFinish(body, finish),
          });
          const appearanceKey = visualFinishKey(finish, prev?.appearanceKey);
          const frameKey: string = environmentLocalKey({
            ownFrame,
            startFrame,
            endFrame,
            stops: stopPositions,
          });

          if (
            prev &&
            !prev.failed &&
            prev.structuralKey === structuralKey &&
            prev.frameKey === frameKey
          ) {
            nextElements.set(id, prev.appearanceKey === appearanceKey
              ? prev
              : updateAppearanceOnly(prev, appearanceKey, finish, counts));
            return;
          }

          // Lower this single connect entry directly with production layPassage (no synthetic stand-ins).
          ++counts.framesEvaluated;
          ++counts.elementsLowered;
          const findings: IEntryFinding[] = [];
          const lowered: IEnvironmentState = lowerConnectEntry(
            input,
            id,
            detachModelData<IAutoMovieEnvironmentPassage>(body),
            ownAnchors,
            stops,
            resolvedAnchors,
            resolvedFixtures,
            resolvedLandings,
            layerFrame,
            digest,
            (fault) => { findings.push({ fault, step: "content", fatal: false }); },
          );
          counts.collisionsEvaluated += lowered.collisions.length;
          counts.supportsEvaluated += lowered.patches.length;
          counts.routesEvaluated += lowered.links.length;
          counts.appearancesEvaluated += lowered.drawings.length;

          nextElements.set(id, buildElementRecord(
            id,
            structuralKey,
            appearanceKey,
            frameKey,
            null,
            ownFrame,
            lowered,
            findings,
          ));
          return;
        }

        // Placed entry (`type: "place"`).
        const at: readonly (string | number)[] = ["entries", id];
        const placeReq = entry.place;
        const parentAnchorPath = placeReq?.on ?? null;
        const placing: Trace = [];
        // Without what it was to stand on, the entry still stands from the origin of the site.
        const parentFrame: IAutoMovieRigidTransform = parentAnchorPath
          ? (attemptDraft(placing, [...at, "place", "on"], () => resolveAnchor(parentAnchorPath, placing)) ??
            rootFrame)
          : rootFrame;
        const offset: IAutoMovieRigidTransform = unitFrame(
          {
            position: placeReq?.offset ?? environmentFrame().position,
            rotation: placeReq?.turn ?? environmentFrame().rotation,
          },
          [...at, "place", "turn"],
          (fault) => { placing.push(fault); },
        );
        const retained = previous?.elements.get(id);
        // Reparenting can leave the frame unchanged. Retain the geometry but
        // keep the new literal dependency for the next edit.
        const priorPath = retained?.parentAnchorPath;
        const prev = retained && priorPath !== parentAnchorPath &&
          (!priorPath || !parentAnchorPath || priorPath.length !== parentAnchorPath.length ||
            priorPath.some((name, i) => parentAnchorPath[i] !== name))
          ? { ...retained, parentAnchorPath } : retained;
        const worldFrame: IAutoMovieRigidTransform = placedFrameKey(
          prepareCompose(parentFrame)(offset),
          prev?.frameKey,
        );
        const finish = readEnvironmentFinish(entry.content);
        const missing = unavailable?.has(id) ?? false;
        const postures = entryPoses?.get(id);
        const structuralKey: string = environmentLocalKey({
          id,
          scope: input.scope,
          ...(postures && { postures: Array.from(postures, ([key, { sample }]) => [key, sample.state]) }),
          seed: input.source.seed ?? null,
          by: placeReq?.by ?? null,
          models: serializeModelTree(input.models.next.get(id)),
          unavailable: missing,
          content: stripVisualFinish(entry.content, finish),
        });
        const appearanceKey = visualFinishKey(finish, prev?.appearanceKey);

        // Case A: Exact cache hit (neither frame, geometry, models, `by`, nor finish changed).
        if (
          prev &&
          prev.structuralKey === structuralKey &&
          prev.frameKey === worldFrame &&
          prev.appearanceKey === appearanceKey
        ) {
          return settle(id, trace, placing, prev);
        }

        // Case B: Visual finish-only edit (frame, geometry, models, `by`, physical material unchanged -> 0 collision/support/route work).
        if (prev && !prev.failed && prev.structuralKey === structuralKey && prev.frameKey === worldFrame) {
          return settle(id, trace, placing, updateAppearanceOnly(prev, appearanceKey, finish, counts));
        }

        // Case C: Pure rigid move (same structuralKey including `by` & models, same visual finish -> 1 frame evaluated, 0 local geometry re-lowering).
        if (
          prev &&
          !prev.failed &&
          !prev.isWorldState &&
          isUprightFrame(rootFrame) &&
          prev.structuralKey === structuralKey &&
          prev.appearanceKey === appearanceKey &&
          canProjectStateRigidly(prev.localState, worldFrame)
        ) {
          ++counts.framesEvaluated;
          return settle(id, trace, placing, projectElementToWorld(
            id,
            structuralKey,
            appearanceKey,
            parentAnchorPath,
            worldFrame,
            prev.localState,
            prev.findings,
            digest,
          ));
        }

        // Case D: New or structurally changed element -> lower ONLY this 1 element.
        ++counts.framesEvaluated;
        ++counts.elementsLowered;
        const findings: IEntryFinding[] = [];
        const directWorld: boolean =
          needsWorldFrame(entry.content) ||
          !isUprightFrame(worldFrame) || !isUprightFrame(rootFrame);
        const localEntry: IEnvironmentInput["source"]["entries"][number] = directWorld
          ? {
              ...entry,
              place: {
                offset: offset.position,
                turn: offset.rotation,
                ...(placeReq?.by ? { by: placeReq.by } : {}),
              },
            }
          : {
              ...entry,
              ...(placeReq?.by ? { place: { by: placeReq.by } } : { place: undefined }),
            };
        const localState: IEnvironmentState = environmentLayout(
          {
            scope: input.scope,
            models: input.models,
            ...(postures && { postures }),
            unavailable: missing ? [id] : undefined,
            source: {
              type: "environment",
              id: input.source.id,
              ...(input.source.seed !== undefined ? { seed: input.source.seed } : {}),
              frame: directWorld ? parentFrame : environmentFrame(),
              entries: [localEntry],
            },
          },
          digest,
          () => {},
          false,
          undefined,
          undefined,
          (finding) => { findings.push(finding); },
          !directWorld,
        );
        counts.collisionsEvaluated += localState.collisions.length;
        counts.supportsEvaluated += localState.patches.length;
        counts.routesEvaluated += localState.links.length;
        counts.appearancesEvaluated += localState.drawings.length;

        settle(id, trace, placing, directWorld
          ? buildElementRecord(
              id,
              structuralKey,
              appearanceKey,
              worldFrame,
              parentAnchorPath,
              worldFrame,
              localState,
              findings,
            )
          : projectElementToWorld(
              id,
              structuralKey,
              appearanceKey,
              parentAnchorPath,
              worldFrame,
              localState,
              findings,
              digest,
            ));
      } catch (error) {
        const faults = environmentFaults(error, ["entries", id, "content"]);
        if (faults[0]) failedOrigins.set(id, faults[0]);
        for (const fault of faults) trace.push(fault);
      }
    }

    for (const id of declarationOrder) {
      resolveEntry(id);
    }

    const draftFaults: EnvironmentFault[] = [];
    const replayed = new Set<string>();
    function replay(id: string): void {
      if (replayed.has(id)) return;
      replayed.add(id);
      for (const row of traces.get(id) ?? []) {
        if (!(row instanceof EnvironmentFault)) replay(row.waits);
        else if (!row.told) draftFaults.push(row);
      }
    }
    for (const id of declarationOrder) replay(id);

    // 3. Assemble final deterministic outputs and complete IEnvironmentState matching environmentLayout.ts.
    const placements: IAutoMovieEnvironment.IPlacement[] = [];
    const spaces: IAutoMovieEnvironment.ISpace[] = [];
    const anchors: IAutoMovieEnvironmentAnchor[] = [];
    const collisions: IAutoMovieEnvironmentCollisionShape[] = [];
    const drawings: IEnvironmentState["drawings"][number][] = [];
    const patches: IEnvironmentState["patches"][number][] = [];
    const grounds: IEnvironmentState["grounds"][number][] = [];
    const lights: IEnvironmentState["lights"][number][] = [];
    const sets: IEnvironmentState["sets"][number][] = [];
    const terrain: IEnvironmentState["terrain"][number][] = [];
    const waters: NonNullable<IEnvironmentState["waters"]> = [];
    const waterRegions: NonNullable<IEnvironmentState["regions"]> = [];
    const instances: IEnvironmentState["instances"][number][] = [];
    const props: IEnvironmentState["props"][number][] = [];
    const portals: IEnvironmentState["portals"][number][] = [];
    const links: IEnvironmentState["links"][number][] = [];
    const layers: IEnvironmentState["layers"][number][] = [];
    const rooms: IEnvironmentState["rooms"][number][] = [];
    const mounts: IEnvironmentState["mounts"][number][] = [];
    const sweeps: IEnvironmentState.ISweeps = { leaves: [], obstacles: [] };
    const fixtures: IEnvironmentState["fixtures"] = resolvedFixtures;
    const hosts: IEnvironmentState["hosts"] = { next: new Map() };
    const tracks: IEnvironmentState["tracks"] = { next: new Map() };
    const mechanism: IEnvironmentState["mechanism"] = {
      joints: [],
      laws: [],
      slides: [],
      ways: [],
    };
    const faults: EnvironmentFault[] = [...rootFaults, ...orderedChildFaults, ...draftFaults];
    const wholeFaults: EnvironmentFault[] = [];
    // One planted model is kept once however many entries plant it.
    const instanceModels = new Map<string, NonNullable<IEnvironmentState["instanceModels"]>[number]>();

    for (const id of declarationOrder) {
      const el = nextElements.get(id);
      if (el && !el.failed) {
        const ws = el.worldState;
        for (const { fault, step } of el.findings) {
          if (fault.told) continue;
          if (step === "content") faults.push(fault);
          else if (step === "whole") wholeFaults.push(fault);
        }
        for (const row of ws.instanceModels ?? [])
          if (!instanceModels.has(row.key)) instanceModels.set(row.key, row);
        for (const row of el.worldPlacements) placements.push(row);
        for (const row of el.worldSpaces) spaces.push(row);
        for (const row of el.worldAnchors) anchors.push(row);
        for (const row of el.worldCollisions) collisions.push(row);
        for (const row of el.worldDrawings) drawings.push(row);
        for (const row of el.worldPatches) patches.push(row);
        for (const row of ws.grounds) grounds.push(row);
        for (const row of ws.lights) lights.push(row);
        for (const row of ws.sets) sets.push(row);
        for (const row of ws.terrain) terrain.push(row);
        if (ws.waters) for (const water of ws.waters) waters.push(water);
        for (const row of ws.instances) instances.push(row);
        for (const row of ws.props) props.push(row);
        for (const row of el.worldPortals) portals.push(row);
        for (const row of el.worldLinks) links.push(row);
        for (const row of ws.layers) layers.push(row);
        for (const row of ws.rooms) rooms.push(row);
        for (const row of ws.mounts) mounts.push(row);
        for (const row of ws.sweeps.leaves) sweeps.leaves.push(row);
        for (const row of ws.sweeps.obstacles) sweeps.obstacles.push(row);
        includeSpacePaths(hosts, [], ws.hosts);
        includeSpacePaths(tracks, [], ws.tracks);
        for (const row of ws.mechanism.joints) mechanism.joints.push(row);
        for (const row of ws.mechanism.laws) mechanism.laws.push(row);
        for (const row of ws.mechanism.slides) mechanism.slides.push(row);
        for (const row of ws.mechanism.ways) mechanism.ways.push(row);
      }
    }
    for (const row of wholeFaults) faults.push(row);
    if (input.source.lightSets?.length)
      selectLightSets(input.source, sets, new Map(lights.map((row) => [row.light.id, row])),
        (fault) => { faults.push(fault); });
    for (const child of nextChildren.values()) {
      const ws = child.worldState;
      for (const row of ws.instanceModels ?? [])
        if (!instanceModels.has(row.key)) instanceModels.set(row.key, row);
      const prefix = child.path;
      const atPath = (p: readonly [string, ...string[]]): readonly [string, ...string[]] =>
        prefix.length ? [prefix[0]!, ...prefix.slice(1), ...p] : p;
      const iterations = childIterations.get(child.pathKey);
      for (const row of child.worldPlacements)
        placements.push(iterations ? { ...row, iterations: [...iterations, ...row.iterations] } : row);
      for (const row of child.worldSpaces) spaces.push(row);
      for (const row of child.worldAnchors) anchors.push(row);
      for (const row of child.worldCollisions) collisions.push(row);
      for (const row of child.worldDrawings) drawings.push(row);
      for (const row of child.worldPatches) patches.push(row);
      for (const row of ws.grounds) grounds.push(row);
      for (const row of ws.lights) lights.push(row);
      for (const row of ws.sets) sets.push(row);
      for (const row of ws.terrain) terrain.push(row);
      for (const water of ws.waters ?? []) waters.push({ ...water, path: atPath(water.path) });
      if (ws.regions && ws.waters?.some((water) => water.regionSpaceId !== null))
        for (const row of ws.regions) waterRegions.push(row);
      for (const row of ws.instances) instances.push({ ...row, path: atPath(row.path) });
      for (const row of ws.props) props.push(row);
      for (const row of child.worldPortals) portals.push(row);
      for (const link of child.worldLinks) {
        if (!prefix.length || !link.sections.some((section) => section.sites?.length)) {
          links.push(link);
        } else {
          links.push({
            ...link,
            sections: link.sections.map((section) =>
              section.sites?.length
                ? { ...section, sites: section.sites.map((ref) => ({ ...ref, thing: atPath(ref.thing) })) }
                : section,
            ),
          });
        }
      }
      for (const row of ws.layers) layers.push(row);
      for (const row of ws.rooms) rooms.push(row);
      for (const row of ws.mounts) mounts.push(row);
      for (const row of ws.sweeps.leaves) sweeps.leaves.push(row);
      for (const row of ws.sweeps.obstacles) sweeps.obstacles.push(row);
      includeSpacePaths(hosts, prefix, ws.hosts);
      includeSpacePaths(tracks, prefix, ws.tracks);
      for (const joint of ws.mechanism.joints) mechanism.joints.push({ ...joint, thing: atPath(joint.thing) });
      for (const slide of ws.mechanism.slides) mechanism.slides.push({ ...slide, car: atPath(slide.car) });
      for (const way of ws.mechanism.ways) mechanism.ways.push({ path: atPath(way.path) });
      for (const row of ws.mechanism.laws) mechanism.laws.push(row);
    }

    // A move alone can erase a span, so this finding belongs to the world
    // placement and must never be carried forward with a local definition.
    const reportSpan = (fault: EnvironmentFault): void => { faults.push(fault); };
    for (const id of declarationOrder) {
      const entry = nextElements.get(id);
      if (entry && !entry.failed)
        checkPlacementSpans(entry.worldPlacements, entry.localState.extents, reportSpan);
    }
    for (const child of nextChildren.values())
      checkPlacementSpans(child.worldPlacements, child.localState.extents, reportSpan, ["space", ...child.path, "layout"]);

    const worldKey: string = digest(collisions);
    const layoutKey: string = digest({
      id: input.source.id,
      scope: input.scope,
      placements: placements.map(({ model, ...rest }) => ({
        ...rest,
        model: model?.key,
      })),
      spaces,
      anchors,
      collisions: worldKey,
      lights,
      sets,
      portals,
      links,
      fixtures,
      tracks,
      instances: instances.map(({ prototypes, ...set }) => ({
        ...set,
        prototypes: prototypes.map(({ id, model }) => ({
          id,
          key: model.key,
        })),
      })),
      props,
      mounts,
      layers,
      mechanism,
    });

    const assembledState: IEnvironmentState = {
      layout: { id: input.source.id, scope: input.scope, placements, spaces, key: layoutKey },
      anchors,
      patches,
      grounds,
      collisions,
      worldKey,
      lights,
      sets,
      drawings,
      terrain,
      waters,
      ...(waterRegions.length ? { regions: waterRegions } : {}),
      instances,
      instanceModels: [...instanceModels.values()],
      props,
      fixtures,
      hosts,
      tracks,
      portals,
      links,
      layers,
      rooms,
      mounts,
      sweeps,
      mechanism,
    };

    const overlapIndex = prepareOverlapIndex(placements);

    return {
      sourceId: input.source.id,
      placements,
      spaces,
      anchors,
      collisions,
      drawings,
      patches,
      portals,
      links,
      tracks,
      mechanism,
      state: assembledState,
      faults,
      counts,
      overlapIndex,
      overlapsOf: overlapIndex.bind(null, counts),
      elements: nextElements,
      children: nextChildren,
      fullKey: null,
    };
  }
}

/** A declaration key cannot identify the work performed by a registered callback. */
function usesProvider(input: IEnvironmentInput): boolean {
  const { kinds } = input;
  return Boolean(kinds?.size && input.source.entries.some(({ content }) => kinds.has(content.type))) ||
    Boolean(input.layouts?.some(({ input: child }) => usesProvider(child)));
}

/**
 * Whether a name of one owner is, or runs through, a name of another. What follows an
 * entry's name may be a site of that entry, so both would answer to the longer name.
 */
function hasAmbiguousNames({ source, layouts }: IEnvironmentInput): boolean {
  if (!layouts?.length) return false;
  const paths = new Set<string>();
  const names = new Set<string>();
  const crossed = new Set<string>();
  const taken = (path: readonly string[]): boolean => {
    const name: string = JSON.stringify(path);
    if (names.has(name) || crossed.has(name)) return true;
    names.add(name);
    for (let length: number = 1; length < path.length; ++length) {
      const before: string = JSON.stringify(path.slice(0, length));
      if (names.has(before)) return true;
      crossed.add(before);
    }
    return false;
  };
  for (const id of new Set(source.entries.map((entry) => entry.id))) if (taken([id])) return true;
  for (const { path, input } of layouts) {
    const key: string = JSON.stringify(path);
    if (paths.has(key)) return true;
    paths.add(key);
    for (const id of new Set(input.source.entries.map((entry) => entry.id)))
      if (taken([...path, id])) return true;
  }
  return false;
}

/** Whether entries wait for each other, so none has a place before the others. */
function hasEntryCycle({ source }: IEnvironmentInput): boolean {
  const waits = new Map<string, readonly string[]>();
  for (const entry of source.entries) {
    if (waits.has(entry.id)) continue;
    // A missing end waits for nothing. The entry that lacks it tells of it at its own field.
    waits.set(entry.id, entry.type === "connect"
      ? [entry.content.from, entry.content.to, ...(entry.content.over ?? []).map((stop) => stop?.at)]
        .flatMap((path) => path?.[0] ?? [])
      : entry.place?.on ? [entry.place.on[0]] : []);
  }
  const open = new Set<string>();
  const closed = new Set<string>();
  const circles = (id: string): boolean => {
    if (closed.has(id)) return false;
    if (open.has(id)) return true;
    open.add(id);
    const found: boolean = (waits.get(id) ?? []).some(circles);
    open.delete(id);
    closed.add(id);
    return found;
  };
  return [...waits.keys()].some(circles);
}

/** Whether a child declares what only the enclosing layout can finish. */
function dependsOnParent({ source, spaceLinks }: IEnvironmentInput): boolean {
  return Boolean(source.links?.length || spaceLinks?.length || source.openings?.length) ||
    source.entries.some(({ content }) =>
      (content.type === "object" && content.prop !== undefined) || content.type === "enclosed" ||
      hasFurnishingProps(content) ||
      (content.type === "terrain" && Boolean(content.borders?.length)));
}

function hasFurnishingProps(content: IEnvironmentInput["source"]["entries"][number]["content"]): boolean {
  return content.type === "furnishing" && Boolean(content.pieces?.some((piece) => piece.prop) ||
    content.rows?.some((row) => row.pieces.some((piece) => piece.prop)));
}

/** Whether nothing that the parent joins, poses or drives reaches into a child. */
function prepareIndependentChild({ source, postures, parts }: IEnvironmentInput) {
  // A repeated layout can have a part at every station. Visit the parent
  // bindings once, on the first child eligible for independent lowering.
  let affected: Set<string> | undefined;
  function mark(id: string): void {
    // stationPathKey escapes literal slashes before joining path segments.
    for (let end = id.lastIndexOf("/"); end >= 0; end = id.lastIndexOf("/", end - 1)) {
      const owner = id.slice(0, end);
      if (affected!.has(owner)) break;
      affected!.add(owner);
      if (!end) break;
    }
  }
  // A jointed part answers to the controls of the whole.
  function jointed(tree: IPathTree<string, IEnvironmentInput.IModel>): boolean {
    if (tree.value?.joints.length) return true;
    for (const child of tree.next.values()) if (jointed(child)) return true;
    return false;
  }
  return ({ path, input: child }: IEnvironmentInput.ILayout): boolean => {
    if (dependsOnParent(child) || child.layouts?.length || child.postures?.size || usesProvider(child) ||
      jointed(child.models) ||
      child.parts?.some((part) => part.model.joints.length || part.openingJoints)) return false;
    if (!parts?.length && !postures?.size) return true;
    if (!affected) {
      affected = new Set();
      for (const id of postures?.keys() ?? []) mark(id);
      for (const part of parts ?? [])
        if (part.openingJoints) mark(qualifyId(source.id, part.path) + "/");
    }
    return !affected.has(qualifyId(source.id, path));
  };
}

/** A child as the enclosing layout takes it, in the world with paths that are still its own. */
function localChildState({ isWorldState, localState, worldState }: {
  readonly isWorldState: boolean;
  readonly localState: IEnvironmentState;
  readonly worldState: IEnvironmentState;
}): IEnvironmentState {
  if (isWorldState) return worldState;
  const { placements, spaces } = localState.layout;
  return {
    ...worldState,
    layout: {
      ...worldState.layout,
      placements: worldState.layout.placements.map((row, i) => ({ ...row, path: placements[i]!.path })),
      spaces: worldState.layout.spaces.map((row, i) => ({ ...row, path: spaces[i]!.path })),
    },
    anchors: worldState.anchors.map((row, i) => ({ ...row, path: localState.anchors[i]!.path })),
  };
}

type EntryPoses = Map<string, Map<string, IEnvironmentInput.IPosture>>;

function requiresFullLayoutFallback(input: IEnvironmentInput, poses?: EntryPoses): boolean {
  // Only the owning entry receives its joint samples. Any unmatched path or
  // moving frame may drive a relation in another layout and needs the full join.
  if (input.postures?.size) {
    const pending = new Map(input.postures);
    for (const { id, content } of input.source.entries) {
      if (!pending.size) break;
      const take = (path: readonly string[]): void => {
        const key = qualifyId(input.source.id, path);
        const posture = pending.get(key);
        if (!posture || posture.frame || posture.slide !== undefined) return;
        pending.delete(key);
        if (!poses) return;
        let local = poses.get(id);
        if (!local) poses.set(id, local = new Map());
        local.set(key, posture);
      };
      if (content.type === "object") {
        const model = content.model;
        if (model && typeof model === "object" && "part" in model && model.copies !== undefined) {
          for (const copy of model.copies) take([id, copy.key]);
        } else take([id]);
      } else if (content.type === "building") {
        for (const level of content.levels)
          for (const opening of level.openings ?? [])
            if (opening.fill.type === "model") take([id, level.id, opening.id]);
      }
    }
    if (pending.size) return true;
  }
  // Lower intersecting entry namespaces together so that only the first owner
  // publishes a frame, a drawable and a collision shape for the shared path.
  if (hasAmbiguousNames(input) || hasEntryCycle(input)) return true;
  // Child parts, ways and independent furnishings are lowered by the child.
  // Only dependencies finalized in the parent need the combined layout.
  if (input.layouts?.some((layout) => dependsOnParent(layout.input))) return true;
  if (input.kinds?.size && input.source.entries.some(({ content }) => input.kinds!.has(content.type)))
    return true;
  if (input.parts?.length || input.ways?.length) return true;
  if (
    input.source.couplings?.length ||
    // Without root entries there is no element work to separate from selection.
    (!input.source.entries.length && input.source.lightSets?.length) ||
    input.source.openings?.length ||
    input.source.links?.length ||
    input.spaceLinks?.length ||
    input.spaceStationAnchors?.length ||
    input.spaceStations?.length
  ) return true;
  for (const entry of input.source.entries) {
    if (entry.type === "place") {
      if (!Object.hasOwn(ENVIRONMENT_KINDS, entry.content.type)) return true;
      if (
        (entry.content.type === "furnishing" && (
          entry.content.room.type === "room" ||
          entry.content.keepClear?.some((area) => "threshold" in area) ||
          hasFurnishingProps(entry.content)
        )) ||
        (entry.content.type === "light" && entry.content.practical !== undefined) ||
        (entry.content.type === "terrain" && (entry.content.borders?.length ||
          entry.content.pads?.some((pad) => pad.area.type === "entry" || pad.area.on ||
            pad.height?.type === "anchor") ||
          entry.content.water?.some((water) => water.levelAnchor) ||
          entry.content.paths?.some((path) => path.points.some((p) => p.type === "anchor")) ||
          entry.content.streams?.some((stream) => stream.points.some((p) => p.type === "anchor")))) ||
        entry.content.type === "carrier" ||
        entry.content.type === "enclosed"
      ) return true;
      if (
        entry.content.type === "object" &&
        (entry.content.prop !== undefined || (entry.content.ways?.length ?? 0) > 0)
      ) return true;
    }
  }
  return false;
}

function serializePart(part: IEnvironmentInput.IPart): unknown {
  return {
    path: part.path,
    frame: part.frame,
    opening: part.opening,
    openingJoints: part.openingJoints,
    ...(part.installation && { installation: installationKey(part.installation) }),
    iterations: part.iterations,
    model: serializeModelResource(part.model),
  };
}

function serializeInputContent(input: IEnvironmentInput, id: string = input.source.id): object {
  return {
    source: { ...stripFrame(input.source), id },
    scope: input.scope,
    models: serializeModelTree(input.models),
    unavailable: input.unavailable ?? null,
    parts: input.parts ? input.parts.map(serializePart) : null,
    ways: input.ways?.map(({ path, track, sections }) => ({
      path, track, sections: sections.map(({ source }) => source),
    })) ?? null,
    spaceSights: input.spaceSights ?? null,
    spaceLinks: input.spaceLinks ?? null,
    spaceStationAnchors: input.spaceStationAnchors ?? null,
    spaceStations: input.spaceStations ?? null,
    layouts: input.layouts
      ? input.layouts.map((l) => ({
          path: l.path,
          iterations: l.iterations,
          frame: l.frame ?? null,
          input: serializeInputContent(l.input),
        }))
      : null,
  };
}

function serializeFullInput(input: IEnvironmentInput): unknown {
  return {
    ...(input.postures && { postures: Array.from(input.postures, ([id, { sample, frame, slide }]) =>
      [id, sample.state, frame, slide]) }),
    frame: input.source.frame ?? null,
    content: serializeInputContent(input),
  };
}

function canProjectChildRigidly(
  localState: IEnvironmentState,
  worldFrame: IAutoMovieRigidTransform,
): boolean {
  if (localState.tracks.value || localState.tracks.next.size > 0) return false;
  if (
    localState.mechanism.joints.length > 0 ||
    localState.mechanism.slides.length > 0 ||
    localState.mechanism.ways.length > 0
  ) {
    return false;
  }
  return canProjectStateRigidly(localState, worldFrame);
}

function wrapChildWorldState(
  pathKey: string,
  path: readonly string[],
  contentKey: string | null,
  frameKey: IAutoMovieRigidTransform,
  worldFrame: IAutoMovieRigidTransform,
  worldState: IEnvironmentState,
  localFaults: readonly EnvironmentFault[],
) {
  const withPrefix = (p: readonly [string, ...string[]]): readonly [string, ...string[]] =>
    path.length ? [path[0]!, ...path.slice(1), ...p] : p;
  return {
    pathKey,
    path,
    contentKey,
    frameKey,
    frame: worldFrame,
    isWorldState: true,
    shareable: false,
    localState: worldState,
    localFaults,
    worldState,
    worldPlacements: worldState.layout.placements.map((row) => ({ ...row, path: withPrefix(row.path) })),
    worldSpaces: worldState.layout.spaces.map((row) => ({ ...row, path: withPrefix(row.path) })),
    worldAnchors: worldState.anchors.map((a) => ({ ...a, path: withPrefix(a.path) })),
    worldCollisions: worldState.collisions,
    worldDrawings: worldState.drawings,
    worldPatches: worldState.patches,
    worldPortals: worldState.portals,
    worldLinks: worldState.links,
  };
}

function buildSnapshotFromFullState(
  sourceId: string,
  fullState: IEnvironmentState,
  faults: readonly EnvironmentFault[],
  counts: environmentElementResults.IWorkCounts,
  fullKey: string | undefined,
  children: environmentElementResults.ISnapshot["children"],
): environmentElementResults.ISnapshot {
  const placements = fullState.layout.placements;
  const overlapIndex = prepareOverlapIndex(placements);
  return {
    sourceId,
    placements,
    spaces: fullState.layout.spaces,
    anchors: fullState.anchors,
    collisions: fullState.collisions,
    drawings: fullState.drawings,
    patches: fullState.patches,
    portals: fullState.portals,
    links: fullState.links,
    tracks: fullState.tracks,
    mechanism: fullState.mechanism,
    state: fullState,
    faults,
    counts,
    overlapIndex,
    overlapsOf: overlapIndex.bind(null, counts),
    elements: new Map(),
    children,
    fullKey,
  };
}

function stripFrame(
  source: IEnvironmentInput["source"],
): Omit<IEnvironmentInput["source"], "frame"> {
  const { frame: _, ...rest } = source;
  return rest;
}

const BUILT_IN_FINISH_KINDS: ReadonlySet<string> = new Set([
  "mass",
  "building",
  "terrain",
  "passage",
]);

const KNOWN_FINISH_KEYS: ReadonlySet<string> = new Set([
  "color",
  "material",
  "metallic",
  "roughness",
]);

function readEnvironmentFinish(
  content: IEnvironmentInput["source"]["entries"][number]["content"],
): IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null {
  if (!BUILT_IN_FINISH_KINDS.has(content.type)) return null;
  if (!("finish" in content)) return null;
  const finish: unknown = content.finish;
  if (typeof finish !== "object" || finish === null || !("color" in finish) || typeof finish.color !== "string") {
    return null;
  }
  // If any unrecognized field sits on `finish`, treat it as structural so no field is ever discarded (#8827).
  for (const key of Object.keys(finish)) {
    if (!KNOWN_FINISH_KEYS.has(key)) return null;
  }
  return finish as IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>;
}

/**
 * Strip ONLY visual-only finish fields (`color`, `metallic`, `roughness`) on
 * built-in kinds whose `finish` carries no unrecognized extension keys, while
 * keeping physical `finish.material` and every extension/unrecognized field
 * inside the structural key (#8827).
 */
function stripVisualFinish(
  content: IEnvironmentInput["source"]["entries"][number]["content"],
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null,
): unknown {
  if (finish !== null) {
    const { finish: _ignored, ...rest } = content as { readonly finish?: unknown; readonly [key: string]: unknown };
    const { color: _color, metallic: _metallic, roughness: _roughness, ...finishStructural } = finish;
    return { content: rest, finishStructural };
  }
  return content;
}

/** Reuse the previous private key only for an exact match, including signed zero. */
function visualFinishKey(
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null,
  previous: IVisualFinish | null | undefined,
): IVisualFinish | null {
  if (finish === null) return null;
  const metallic = finish.metallic ?? null;
  const roughness = finish.roughness ?? null;
  if (previous && previous.color === finish.color &&
    Object.is(previous.metallic, metallic) && Object.is(previous.roughness, roughness)) return previous;
  return { color: finish.color, metallic, roughness };
}

/** Deterministically serialize a model path-tree slice so edits to resolved resources invalidate only affected elements. */
function serializeModelTree(
  tree: IPathTree<string, IEnvironmentInput.IModel> | undefined,
): unknown {
  if (!tree) return null;
  const entries = [...tree.next.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, child]) => [key, serializeModelTree(child)] as const);
  return {
    value: tree.value ? serializeModelResource(tree.value) : null,
    next: entries,
  };
}

function serializeModelResource(model: IEnvironmentInput.IModel): unknown {
  const poses = model.poses
    ? [...model.poses.entries()]
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, serializeModelResource(v)] as const)
    : null;
  return {
    // Publication content already identifies the scene and collision solids.
    // Labels and occurrence-dependent controls and poses remain independent.
    publication: model.publication.key,
    id: model.publication.model.id,
    name: model.publication.model.name,
    fixed: model.fixed,
    joints: model.joints,
    laws: model.laws,
    controls: model.controls ?? null,
    state: model.state ?? null,
    poses,
  };
}

function recolorDrawings(
  drawings: IEnvironmentState["drawings"],
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>,
  inherited: ReadonlyMap<string, true> | undefined,
): IEnvironmentState["drawings"] {
  return drawings.map((draw) => ({
    ...draw,
    model: {
      ...draw.model,
      materials: draw.model.materials.map((mat) =>
        !inherited || inherited.has(mat.id) ? environmentMaterial(mat.id, finish) : mat),
    },
  }));
}

function updateAppearanceOnly<T extends {
  readonly appearanceKey: IVisualFinish | null;
  readonly localState: IEnvironmentState;
  readonly worldState: IEnvironmentState;
  readonly worldDrawings: IEnvironmentState["drawings"];
}>(
  prev: T,
  appearanceKey: IVisualFinish | null,
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null,
  counts: environmentElementResults.IWorkCounts,
): T {
  ++counts.appearancesEvaluated;
  if (!finish) return { ...prev, appearanceKey };
  // Update BOTH worldDrawings AND localState.drawings so subsequent rigid moves project the new finish.
  const inherited = prev.localState.buildingFinish;
  const repaintTerrain = (state: IEnvironmentState): IEnvironmentState["terrain"] =>
    state.terrain.map((terrain) => ({
      ...terrain,
      finish: detachModelData<IAutoMovieEnvironmentFinish>(finish),
    }));
  const localDrawings = recolorDrawings(prev.localState.drawings, finish, inherited);
  const worldDrawings = prev.worldDrawings === prev.localState.drawings
    ? localDrawings : recolorDrawings(prev.worldDrawings, finish, inherited);
  const terrain = repaintTerrain(prev.localState);
  return {
    ...prev,
    appearanceKey,
    localState: {
      ...prev.localState,
      terrain,
      drawings: localDrawings,
    },
    worldState: {
      ...prev.worldState,
      terrain: prev.worldState.terrain === prev.localState.terrain ? terrain : repaintTerrain(prev.worldState),
      drawings: worldDrawings,
    },
    worldDrawings,
  };
}

/** World lattices, carrier tracks and emitted lights are resolved in their final frame. */
function needsWorldFrame(content: IEnvironmentInput["source"]["entries"][number]["content"]): boolean {
  return content.type === "terrain" || content.type === "light" || content.type === "carrier" ||
    content.type === "enclosed" || (content.type === "object" && Boolean(content.space?.surfaces?.some(
      ({ height }) => height.kind === "heightfield" || height.kind === "graded",
    )));
}

function canProjectStateRigidly(
  localState: IEnvironmentState,
  worldFrame: IAutoMovieRigidTransform,
): boolean {
  if (localState.terrain.length > 0 || localState.instances.length > 0 || localState.lights.length > 0) {
    return false;
  }
  if (!isUprightFrame(worldFrame)) return false;
  if (localState.patches.length === 0) return true;
  const isIdentity: boolean =
    worldFrame.position.x === 0 &&
    worldFrame.position.y === 0 &&
    worldFrame.position.z === 0 &&
    worldFrame.rotation.x === 0 &&
    worldFrame.rotation.y === 0 &&
    worldFrame.rotation.z === 0 &&
    Math.abs(worldFrame.rotation.w) === 1;
  if (!isIdentity) {
    for (const patch of localState.patches) {
      if (patch.rule.kind !== "constant" && patch.rule.kind !== "plane") return false;
    }
  }
  return true;
}

function projectElementToWorld(
  id: string,
  structuralKey: string,
  appearanceKey: IVisualFinish | null,
  parentAnchorPath: readonly [string, ...string[]] | null,
  worldFrame: IAutoMovieRigidTransform,
  localState: IEnvironmentState,
  findings: readonly IEntryFinding[],
  digest: (value: unknown) => string,
) {
  const projected = projectStateToWorld(localState, worldFrame, [], digest);
  return {
    id,
    structuralKey,
    appearanceKey,
    frameKey: worldFrame,
    parentAnchorPath,
    frame: worldFrame,
    isWorldState: false,
    failed: findings.some((finding) => finding.fatal),
    localState,
    findings,
    ...projected,
  };
}

function projectChildToWorld(
  pathKey: string,
  path: readonly string[],
  contentKey: string,
  frameKey: IAutoMovieRigidTransform,
  worldFrame: IAutoMovieRigidTransform,
  localState: IEnvironmentState,
  localFaults: readonly EnvironmentFault[],
  shareable: boolean,
  digest: (value: unknown) => string,
) {
  const projected = projectStateToWorld(localState, worldFrame, path, digest);
  return {
    pathKey,
    path,
    contentKey,
    frameKey,
    frame: worldFrame,
    isWorldState: false,
    shareable,
    localState,
    localFaults,
    ...projected,
  };
}

function projectStateToWorld(
  localState: IEnvironmentState,
  worldFrame: IAutoMovieRigidTransform,
  prefix: readonly string[],
  digest: (value: unknown) => string,
) {
  const identity = environmentFrame();
  const moved: boolean = placedFrameKey(worldFrame, identity) !== identity;
  const compose = moved ? prepareCompose(worldFrame) : (frame: IAutoMovieRigidTransform) => frame;
  const mapPoint = moved ? preparePoint(worldFrame) : (point: IAutoMovieVector3) => point;
  const mapNormal = (n: IAutoMovieVector3): IAutoMovieVector3 =>
    moved ? rotateVector(worldFrame.rotation, n) : n;
  const withPrefix = (p: readonly [string, ...string[]]): readonly [string, ...string[]] =>
    prefix.length ? [prefix[0]!, ...prefix.slice(1), ...p] : p;

  // Bound the original form at the composed frame. Even a translation can
  // uncover a span that was smaller than one ulp at the local origin.
  const solidBounds = new Map<IAutoMovieWorldBounds, IAutoMovieWorldBounds>();
  const worldPlacements = localState.layout.placements.map((row) => {
    const frame = compose(row.frame);
    const extent = moved ? localState.extents?.get(row.id) : undefined;
    const bounds = extent
      ? placedExtent(extent, of(frame.position, frame.rotation))
      : moved && row.bounds ? transformWorldBounds(row.bounds, worldFrame) : row.bounds;
    if (row.bounds && bounds) solidBounds.set(row.bounds, bounds);
    return { ...row, path: withPrefix(row.path), frame, bounds };
  });
  const worldSpaces = localState.layout.spaces.map((row) => ({
    ...row,
    path: withPrefix(row.path),
    ...(row.frame ? { frame: compose(row.frame) } : {}),
  }));
  const worldAnchors = localState.anchors.map((a) => ({
    ...a,
    path: withPrefix(a.path),
    frame: compose(a.frame),
  }));
  const dy: number = worldFrame.position.y;
  const worldPatches = localState.patches.map((patch) => {
    if (!moved) return patch;
    let rule = patch.rule;
    // A rule in layer coordinates moves with its frame, unchanged.
    if (!patch.layerFrame && rule.kind === "constant") {
      if (dy !== 0) rule = { ...rule, value: rule.value + dy };
    } else if (!patch.layerFrame && rule.kind === "plane") {
      const up = mapNormal({ x: -rule.slopeX, y: 1, z: -rule.slopeZ });
      const slopeX: number = -up.x / up.y;
      const slopeZ: number = -up.z / up.y;
      const foot = mapPoint({ x: 0, y: rule.originHeight, z: 0 });
      rule = {
        kind: "plane",
        originHeight: planeHeight(foot.y, -slopeX, -slopeZ, foot.x, foot.z),
        slopeX,
        slopeZ,
      };
    }
    const onward = patch.onward && mapNormal({ x: patch.onward.x, y: 0, z: patch.onward.z });
    return {
      ...patch,
      rule,
      ...(patch.layerFrame && { layerFrame: compose(patch.layerFrame) }),
      ...(onward ? { onward: { x: onward.x, z: onward.z } } : {}),
      support: {
        ...patch.support,
        boundary: patch.support.boundary.map(mapPoint),
        holes: patch.support.holes.map((ring) => ring.map(mapPoint)),
      },
    };
  });
  const groundById = new Map<string, IAutoMovieEnvironmentCollisionShape>();
  if (moved && worldPatches.length) {
    const shapeOf = prepareGroundShapes(digest);
    for (const patch of worldPatches)
      for (const shape of shapeOf(patch)) groundById.set(shape.id, shape);
  }
  // A solid and the obstacle that it is share one box.
  const worldCollisions = localState.collisions.map((c) => {
    if (c.geometry.kind === "ground") {
      return groundById.get(c.id) ?? c;
    }
    const frame = compose(c.frame);
    let bounds: IAutoMovieWorldBounds = c.bounds;
    if (moved) {
      let measure = localState.shapeBounds?.get(c.geometry);
      if (!measure) {
        const own = { id: c.id, material: "", transform: frame };
        measure = preparePhysicalShapeBoundsFromFrame(c.geometry.kind === "hull"
          ? { ...c.geometry, ...own, points: [...c.geometry.points] }
          : { ...c.geometry, ...own });
      }
      bounds = measure(frame.position, frame.rotation);
    }
    solidBounds.set(c.bounds, bounds);
    return { ...c, frame, bounds };
  });
  const worldPortals = localState.portals.map((portal) => ({
    ...portal,
    frame: compose(portal.frame),
  }));
  const worldLinks = localState.links.map((link) => ({
    ...link,
    sections: link.sections.map((section) => ({
      ...section,
      points: [
        mapPoint(section.points[0]),
        mapPoint(section.points[1]),
        ...section.points.slice(2).map(mapPoint),
      ] as readonly [
        IAutoMovieEnvironmentAnchor["frame"]["position"],
        IAutoMovieEnvironmentAnchor["frame"]["position"],
        ...IAutoMovieEnvironmentAnchor["frame"]["position"][],
      ],
    })),
  }));
  const worldRooms = localState.rooms.map((room) => ({
    ...room,
    ...(room.openSides && { openSides: room.openSides.map((side) => ({
      ...side, ...(side.outline && { outline: side.outline.map(mapPoint) }),
    })) }),
    faces: room.faces.map((face) => ({
      ...face,
      outline: face.outline.map(mapPoint),
      holes: face.holes.map((hole) => hole.map(mapPoint)),
      normal: mapNormal(face.normal),
      openings: face.openings.map((opening) => ({
        ...opening,
        outline: opening.outline.map(mapPoint),
      })),
    })),
  }));
  const worldLayers = localState.layers.map((layer) => ({
    ...layer,
    boundaries: layer.boundaries.map((boundary) =>
      boundary.face
        ? {
            ...boundary,
            face: {
              ...boundary.face,
              origin: mapPoint(boundary.face.origin),
              rotation: compose({
                position: boundary.face.origin,
                rotation: boundary.face.rotation,
              }).rotation,
            },
          }
        : boundary,
    ),
    spaces: layer.spaces.map((space) => ({
      ...space,
      cells: space.cells.map((cell) => ({
        ...cell,
        planes: cell.planes.map((plane) => {
          const normal = mapNormal(plane.normal);
          const shift: number =
            normal.x * worldFrame.position.x +
            normal.y * worldFrame.position.y +
            normal.z * worldFrame.position.z;
          return {
            ...plane,
            normal,
            offset: plane.offset + shift,
          };
        }),
      })),
      ...(space.shell
        ? {
            shell: {
              ...space.shell,
              vertices: space.shell.vertices.map(mapPoint),
            },
          }
        : {}),
    })),
  }));
  const worldMounts = localState.mounts.map((mount) => ({
    ...mount,
    point: mapPoint(mount.point),
    normal: mapNormal(mount.normal),
  }));
  const worldSweeps: IEnvironmentState.ISweeps = {
    leaves: localState.sweeps.leaves.map((leaf) => ({
      ...leaf,
      frame: compose(leaf.frame),
      ...(leaf.carriers
        ? { carriers: leaf.carriers.map((c) => ({ ...c, frame: compose(c.frame) })) }
        : {}),
    })),
    obstacles: localState.sweeps.obstacles.map((obs) => {
      const box = obs.box ? { ...obs.box, transform: compose(obs.box.transform) } : null;
      const bounds = solidBounds.get(obs.bounds) ?? (!moved ? obs.bounds : box
        ? preparePhysicalShapeBoundsFromFrame(box)(box.transform.position, box.transform.rotation)
        : transformWorldBounds(obs.bounds, worldFrame));
      return { ...obs, bounds, box };
    }),
  };
  const worldTerrain = localState.terrain.map((t) => ({
    ...t,
    frame: compose(t.frame),
    ...(t.pathFaces && { pathFaces: t.pathFaces.map((f) => ({
      ...f, pieces: f.pieces.map((ring) => ring.map(mapPoint)),
    })) }),
    faces: t.faces.map((f) => ({
      ...f,
      pieces: f.pieces.map((ring) => ring.map(mapPoint)),
    })),
  }));
  const worldState: IEnvironmentState = {
    ...localState,
    instances: localState.instances.map((set) => ({ ...set, frame: compose(set.frame) })),
    fixtures: mapEnvironmentFixtures(localState.fixtures, (fixture) => ({
      ...fixture, frame: compose(fixture.frame),
      stops: fixture.stops?.map((stop) => ({ ...stop, frame: compose(stop.frame) })) ?? null,
    })),
    layout: { ...localState.layout, placements: worldPlacements, spaces: worldSpaces },
    anchors: worldAnchors,
    patches: worldPatches,
    collisions: worldCollisions,
    drawings: localState.drawings,
    terrain: worldTerrain,
    portals: worldPortals,
    links: worldLinks,
    layers: worldLayers,
    rooms: worldRooms,
    mounts: worldMounts,
    sweeps: worldSweeps,
  };

  return {
    worldState,
    worldPlacements,
    worldSpaces,
    worldAnchors,
    worldCollisions,
    worldDrawings: localState.drawings,
    worldPatches,
    worldPortals,
    worldLinks,
  };
}

function buildElementRecord(
  id: string,
  structuralKey: string,
  appearanceKey: IVisualFinish | null,
  frameKey: IAutoMovieRigidTransform | string,
  parentAnchorPath: readonly [string, ...string[]] | null,
  frame: IAutoMovieRigidTransform,
  state: IEnvironmentState,
  findings: readonly IEntryFinding[],
) {
  return {
    id,
    structuralKey,
    appearanceKey,
    frameKey,
    parentAnchorPath,
    frame,
    isWorldState: true,
    failed: findings.some((finding) => finding.fatal),
    localState: state,
    findings,
    worldState: state,
    worldPlacements: state.layout.placements,
    worldAnchors: state.anchors,
    worldCollisions: state.collisions,
    worldDrawings: state.drawings,
    worldPatches: state.patches,
    worldSpaces: state.layout.spaces,
    worldPortals: state.portals,
    worldLinks: state.links,
  };
}

function qualifyId(sourceId: string, path: readonly string[]): string {
  return stationPathKey([sourceId, ...path]);
}

function unitFrame(
  frame: IAutoMovieRigidTransform,
  segments: readonly (string | number)[],
  report: (fault: EnvironmentFault) => void,
): IAutoMovieRigidTransform {
  const { x, y, z, w } = frame.rotation;
  const length: number = hypotBinary64(x, y, z, w);
  const off: number = Math.abs(length - 1);
  if (off <= weldDistance(1)) return frame;
  if (off > UNIT_TOLERANCE) report(new EnvironmentFault(segments, "Expected a unit rotation"));
  return {
    position: frame.position,
    rotation: length > 0 && length < Infinity
      ? { x: x / length, y: y / length, z: z / length, w: w / length }
      : environmentFrame().rotation,
  };
}

/**
 * Lower a single `connect` entry directly through production `layPassage` using the
 * already-resolved world anchors, fixtures and landings — zero synthetic stubs.
 */
function lowerConnectEntry(
  input: IEnvironmentInput,
  id: string,
  body: IAutoMovieEnvironmentPassage,
  ownAnchors: readonly IAutoMovieEnvironmentAnchor[],
  stops: readonly (IAutoMovieVector3 | undefined)[],
  resolvedAnchors: ReadonlyMap<string, IAutoMovieRigidTransform>,
  resolvedFixtures: IEnvironmentState["fixtures"],
  resolvedLandings: ReadonlyMap<string, string>,
  layerFrame: IAutoMovieRigidTransform | undefined,
  digest: (value: unknown) => string,
  report: (fault: EnvironmentFault) => void,
): IEnvironmentState {
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  const placements: IAutoMovieEnvironment.IPlacement[] = [];
  const spaces: IAutoMovieEnvironment.ISpace[] = [];
  const spaceIds = new Set<string>();
  const extents: NonNullable<IEnvironmentState["extents"]> = new Map();
  const state: IEnvironmentState = {
    layout: { id: input.source.id, scope: input.scope, placements, spaces, key: "" },
    extents,
    anchors: [...ownAnchors],
    patches: [],
    grounds: [],
    collisions: [],
    worldKey: "",
    lights: [],
    sets: [],
    drawings: [],
    terrain: [],
    instances: [],
    instanceModels: [],
    props: [],
    fixtures: resolvedFixtures,
    hosts: { next: new Map() },
    tracks: { next: new Map() },
    portals: [],
    links: [],
    layers: [],
    rooms: [],
    mounts: [],
    sweeps: { leaves: [], obstacles: [] },
    mechanism: { joints: [], laws: [], slides: [], ways: [] },
  };
  const boxes = prepareModelBoxes();
  const attempt = <Value>(segments: readonly (string | number)[], operation: () => Value): Value | undefined => {
    try {
      return operation();
    } catch (error) {
      for (const fault of environmentFaults(error, segments)) report(fault);
      return undefined;
    }
  };
  const qualify = (path: Path): string => qualifyId(input.source.id, path);
  const address = (path: Path): string => stationPathKey(path);
  const anchor = (path: Path): Frame => {
    const found = resolvedAnchors.get(JSON.stringify(path));
    if (!found) throw new EnvironmentFault([], `Unknown anchor ${JSON.stringify(path)}`);
    return found;
  };
  const shapeOf = prepareGroundShapes(digest);
  const space = (
    spaceId: string,
    path: Path,
    patches: IEnvironmentState.IPatch[],
    frame?: Frame | null,
  ): void => {
    const at = ["entries", path[0], "content"];
    if (spaceIds.has(spaceId)) throw new EnvironmentFault(at, `Duplicate space ${spaceId}`);
    const surfaces = new Set<string>();
    const kept = patches.filter(
      ({ support: { surfaceId } }) => surfaces.size < surfaces.add(surfaceId).size,
    );
    if (kept.length < patches.length) {
      report(new EnvironmentFault(at, `Duplicate surface in ${spaceId}`));
    }
    spaceIds.add(spaceId);
    const ownFrame: Frame | undefined = frame === null
      ? undefined
      : frame && !isUprightFrame(frame)
        ? frame
        : layerFrame;
    spaces.push({
      id: spaceId,
      path,
      surfaces: [...surfaces],
      ...(ownFrame ? { frame: ownFrame } : {}),
    });
    for (const row of kept) state.patches.push(row);
    for (const patch of kept) state.collisions.push(...shapeOf(patch));
  };
  const built = (
    path: Path,
    frame: Frame,
    scene: IAutoMovieModel,
    shapes: readonly IAutoMoviePhysicalShape[],
    material?: AutoMovieModelMaterial,
    release?: IAutoMovieEnvironment.IPlacement["release"],
    extent = restExtent(scene.parts),
  ): void => {
    const qualifiedId: string = qualify(path);
    extents.set(qualifiedId, extent);
    const bounds: IAutoMovieWorldBounds = placedExtent(
      extent,
      of(frame.position, frame.rotation),
    );
    placements.push({
      id: qualifiedId,
      entryId: path[0],
      path,
      iterations: [],
      frame,
      model: null,
      bounds,
      anchored: true,
      anchoredParts: scene.parts.map((part) => part.id),
      ...(release && { release }),
    });
    for (const shape of shapes) {
      const solid = environmentShape(
        qualifiedId,
        shape.id,
        0,
        frame,
        shape,
        true,
        material ?? null,
      );
      state.collisions.push(solid);
      state.sweeps.obstacles.push({
        node: qualifiedId,
        bounds: solid.bounds,
        box: shape.kind === "box" ? { ...shape, transform: solid.frame } : null,
      });
    }
    state.drawings.push({ placement: qualifiedId, model: scene });
  };
  const builder: IEnvironmentBuilder = {
    ...boxes,
    state,
    ...(layerFrame ? { layerFrame } : {}),
    seed: input.source.seed,
    unit: (frame, segments) => unitFrame(frame, segments, report),
    record: (placement) => { placements.push(placement); },
    qualify,
    address,
    anchor,
    publish: () => {},
    lookup: () => {
      throw new EnvironmentFault(["entries", id, "content"], "Connect entry does not look up models");
    },
    space,
    built,
    place: () => {},
    sites: () => {},
    modelSites: () => new Map(),
    rooms: new Map(),
    landings: new Map(resolvedLandings),
    footprints: new Map(),
    couplings: [],
    report,
    attempt,
  };
  attempt(["entries", id, "content"], () => layPassage(builder, id, body, stops));
  // The way reads the openings at its ends and owns none, so it keeps none past a later edit.
  return { ...state, fixtures: { next: new Map() } };
}

function transformWorldBounds(
  bounds: IAutoMovieWorldBounds,
  frame: IAutoMovieRigidTransform,
): IAutoMovieWorldBounds {
  const zeroRot: boolean =
    frame.rotation.x === 0 &&
    frame.rotation.y === 0 &&
    frame.rotation.z === 0 &&
    Math.abs(frame.rotation.w) === 1;
  if (zeroRot) {
    return {
      min: {
        x: bounds.min.x + frame.position.x,
        y: bounds.min.y + frame.position.y,
        z: bounds.min.z + frame.position.z,
      },
      max: {
        x: bounds.max.x + frame.position.x,
        y: bounds.max.y + frame.position.y,
        z: bounds.max.z + frame.position.z,
      },
    };
  }
  return placedExtent(bounds, of(frame.position, frame.rotation));
}
