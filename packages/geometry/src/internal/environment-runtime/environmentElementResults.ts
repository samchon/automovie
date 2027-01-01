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
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IVisualFinish } from "./IVisualFinish";
import type { IEntryFinding } from "./IEntryFinding";
import { applyLayoutCouplings } from "./applyLayoutCouplings";
import { bindChildLayout } from "./bindChildLayout";
import { canShareChildLayout } from "./canShareChildLayout";
import { checkPlacementSpans } from "./checkPlacementSpans";
import { circularEntries } from "./circularEntries";
import { collectTreeModels } from "./collectTreeModels";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { environmentLights } from "./environmentLights";
import { environmentLocalKey } from "./environmentLocalKey";
import { environmentShape } from "./environmentShape";
import { prepareGroundShapes } from "./prepareGroundShapes";
import { hasFurnishingProps } from "./hasFurnishingProps";
import { includeSpacePaths } from "./includeSpacePaths";
import { installationKey } from "./installationKey";
import { isUprightFrame } from "./isUprightFrame";
import { joinsOtherEntries } from "./joinsOtherEntries";
import { layPassage } from "./layPassage";
import { mapEnvironmentFixtures } from "./mapEnvironmentFixtures";
import { passageEnds } from "./passageEnds";
import { passageFrame } from "./passageFrame";
import { placedFrameKey } from "./placedFrameKey";
import { placementKeys } from "./placementKeys";
import { prepareLookBinding } from "./prepareLookBinding";
import { prepareModelBoxes } from "./prepareModelBoxes";
import { publishEnvironmentLayout } from "./publishEnvironmentLayout";
import { readEnvironmentFinish } from "./readEnvironmentFinish";
import { recolorDrawing } from "./recolorDrawing";
import { selectLightSets } from "./selectLightSets";
import { selectSeparateEntries } from "./selectSeparateEntries";
import { prepareOverlapIndex } from "./prepareOverlapIndex";
import { serializeModelResource } from "./serializeModelResource";
import { serializeModelTree } from "./serializeModelTree";
import { sortedRows } from "./sortedRows";
import { stationPathKey } from "./stationPathKey";
import { stripVisualFinish } from "./stripVisualFinish";
import { visualFinishKey } from "./visualFinishKey";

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
    readonly things?: environmentLayout.IProducts["things"];
    /** The placed models that its rows show. */
    readonly looks: ILooks;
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
    /** Physical inputs of a child whose generated rows can be painted by entry. */
    readonly paintKey?: string | undefined;
    /** The finish that each of those entries has been painted with. */
    readonly finishes?: ReadonlyMap<string, IVisualFinish> | undefined;
    /** The placed models that its rows show. */
    readonly looks: ILooks;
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

  /** Rule results precede all child rows in the published mechanism. */
  interface IRootRules {
    readonly things: environmentLayout.IProducts["things"];
    readonly joints: number;
    readonly laws: number;
    readonly faults: readonly EnvironmentFault[];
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
    /** Publication order of a layout without appended child products. */
    readonly independentOrder?: readonly string[];
    /** Ordered declaration identity, including rules refused during binding. */
    readonly ruleKey?: string;
    readonly selectionKey?: string;
    readonly rootRules?: IRootRules;
    readonly joined?: IJoinedProducts;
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
    interface ISignature {
      readonly id: string;
      readonly key: string;
      readonly looks: ILooks;
    }
    const signatures = new Map<IEnvironmentInput, ISignature>();
    const paintKeys = new Map<string, string>();
    let definitions: Map<string, ICachedChild> | undefined;

    const layerFrame: IAutoMovieRigidTransform | undefined = isUprightFrame(rootFrame)
      ? undefined
      : rootFrame;
    const unavailable: ReadonlySet<string> | undefined =
      input.unavailable?.length ? new Set(input.unavailable) : undefined;
    const entryById = new Map<string, IEnvironmentInput["source"]["entries"][number]>();
    const declarationOrder: string[] = [];
    const nameFaults: EnvironmentFault[] = [];
    for (const entry of input.source.entries) {
      if (!entry.id.trim() || entryById.has(entry.id)) {
        nameFaults.push(new EnvironmentFault(["entries", entry.id], "Missing or duplicate entry id"));
        continue;
      }
      entryById.set(entry.id, entry);
      declarationOrder.push(entry.id);
    }
    // Both routes keep an entry in this one form, so it stands when the other route is taken.
    const nextElements = new Map<string, ICachedElement>();

    // The parent still resolves shared openings, borders and placements.
    // Root rules and light selections consume its results independently.
    const ruleKey: string | undefined = input.source.couplings?.length
      ? environmentLocalKey(input.source.couplings) : undefined;
    const entryPoses: EntryPoses | undefined = input.postures?.size ? new Map() : undefined;
    const unmatched: ReadonlyMap<string, IEnvironmentInput.IPosture> = takeEntryPoses(input, entryPoses);
    if (requiresFullLayoutFallback(input, unmatched)) {
      const selected: IJoinedSelection | undefined = usesProvider(input)
        ? undefined : selectJoinedProducts(input, ruleKey, previous?.joined);
      const fullKey: string | undefined = selected?.physical;
      if (selected && previous?.joined && previous.fullKey === fullKey) {
        const edited = reuseJoinedProducts(input, selected, previous, previous.joined, digest, counts);
        if (edited) return edited;
      }
      // The complete layout joins what the parent holds. A child that takes no part
      // in it keeps its own result, whichever edit asked for the join.
      const prepared = new Map<IEnvironmentInput.ILayout, environmentLayout.IPrepared>();
      const kept = new Map<string, ICachedChild>();
      const shown = new Map<IEnvironmentInput.ILayout, ILooks["models"]>();
      const reused = { collisions: 0, supports: 0, routes: 0, appearances: 0 };
      const independent = prepareIndependentChild(input);
      if (input.layouts?.length && !hasAmbiguousNames(input)) for (const layoutSpec of input.layouts) {
        if (!independent(layoutSpec)) continue;
        const { cached, frameFaults } = lowerChild(layoutSpec);
        const state = localChildState(cached);
        prepared.set(layoutSpec, { state, faults: [...frameFaults, ...cached.localFaults] });
        kept.set(cached.pathKey, cached);
        shown.set(layoutSpec, cached.looks.models);
        reused.collisions += state.collisions.length;
        reused.supports += state.patches.length;
        reused.routes += state.links.length;
        reused.appearances += state.drawings.length;
      }
      const faults: EnvironmentFault[] = [];
      const deferred: environmentLayout.IDeferred | undefined = selected ? {
        faults, built: new Map(), terrain: new Map(), native: [], joints: 0, laws: 0,
        definitions: new Map(), bodies: new Map(), entries: new Map(), recalled: new Set(), shown: new Map(),
        retained: new Set(),
        couplingAt: 0, anchors: [], placements: 0,
      } : undefined;
      const things: environmentLayout.IProducts["things"] = new Map();
      // An entry that no relation reaches into is laid out as it is without any relation.
      const separate: ReadonlySet<string> = selectSeparateEntries(input, unmatched);
      const keep = (
        id: string, element: ICachedElement, fits: (state: IEnvironmentState) => boolean,
      ): ICachedElement | undefined => {
        if (!fits(element.worldState)) return undefined;
        nextElements.set(id, element);
        return element;
      };
      const fullState: IEnvironmentState = environmentLayout(input, digest, (fault) => {
        faults.push(fault);
      }, false, undefined, prepared, undefined, false, {
        things, deferred, prior: deferred ? previous?.joined?.base.deferred : undefined,
        apart: {
          takes: (id) => separate.has(id),
          place: (id, parent, offset, fits) => keep(id, layPlaced(id, parent, offset), fits),
          connect: (id, way, fits) => keep(id, layConnected(id, way), fits),
        },
      });
      const shownBy = new Map<string, ILooks["models"]>();
      const lent = new Set<unknown>();
      for (const [id, { looks, worldState }] of nextElements) {
        shownBy.set(qualifyId(input.source.id, [id]), looks.models);
        // The entry has counted its own work.
        for (const rows of [worldState.collisions, worldState.patches, worldState.links, worldState.drawings])
          for (const row of rows) lent.add(row);
      }
      // An entry whose record stands again asks for no work of its own. The relations between
      // entries are joined over the whole, and what they replace is no longer a retained row.
      const recalled = (path: readonly string[], source: IEnvironmentInput["source"]): number => {
        let count: number = 0;
        if (deferred?.recalled.size)
          for (const id of new Set(source.entries.map((entry) => entry.id)))
            if (deferred.recalled.has(qualifyId(input.source.id, [...path, id]))) ++count;
        return count;
      };
      const standing: number = recalled([], input.source) + nextElements.size;
      const spaces: number = (input.layouts ?? []).filter((layout) => !prepared.has(layout) &&
        !(layout.input.source.entries.length && !layout.input.layouts?.length &&
          recalled(layout.path, layout.input.source) === layout.input.source.entries.length)).length;
      const made = (rows: readonly unknown[]): number => {
        let count: number = 0;
        for (const row of rows) if (!deferred?.retained.has(row) && !lent.has(row)) ++count;
        return count;
      };
      counts.framesEvaluated += input.source.entries.length - standing + (input.parts?.length ?? 0) +
        (input.ways?.length ?? 0) + spaces;
      counts.elementsLowered += input.source.entries.length - standing;
      counts.childSpacesLowered += spaces;
      counts.collisionsEvaluated += made(fullState.collisions) - reused.collisions;
      counts.supportsEvaluated += made(fullState.patches) - reused.supports;
      counts.routesEvaluated += made(fullState.links) - reused.routes;
      counts.appearancesEvaluated += made(fullState.drawings) - reused.appearances;
      if (!selected || !deferred)
        return buildSnapshotFromFullState(input.source.id, fullState, faults, counts, fullKey, kept, nextElements);
      const base: IJoinedBase = {
        deferred, things, mechanism: fullState.mechanism, sets: fullState.sets, lights: fullState.lights,
      };
      // A record shows the model objects that it was made with, not those of this request.
      const looks: ILooks = inputLooks(input, (layout) => shown.get(layout), (owner) =>
        shownBy.get(owner) ?? deferred.shown.get(owner));
      const joined: IJoinedProducts = joinProducts(input, selected, base, looks, fullState);
      const retainedWorld: string | undefined = previous &&
        previous.collisions.length === fullState.collisions.length &&
        fullState.collisions.every((solid, i) => previous!.collisions[i] === solid)
        ? previous.state.worldKey : undefined;
      const state: IEnvironmentState = publishEnvironmentLayout({
        ...fullState, mechanism: joined.mechanism, sets: joined.sets, lights: joined.lights,
      }, digest, retainedWorld);
      return {
        ...buildSnapshotFromFullState(input.source.id, state, joined.faults, counts, fullKey, kept, nextElements),
        joined,
      };
    }

    /** What the frame of the place and the names of its entries are found with, before any child. */
    const rootFaults: EnvironmentFault[] = [...rootFrameFaults, ...nameFaults];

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
      const known: ISignature | undefined = signatures.get(child);
      const signature: ISignature = known?.id === id ? known : {
        id, key: environmentLocalKey(serializeInputContent(child, id)), looks: inputLooks(child),
      };
      if (!known) signatures.set(child, signature);
      const { key: contentKey, looks } = signature;
      // Paint and bind only what can stand at the asked frame without a new layout.
      const usable: ICachedChild | undefined = prior && !dynamic &&
        prior.localState.layout.id === child.source.id &&
        (prior.frameKey === frameKey ||
          (!prior.isWorldState && canProjectChildRigidly(prior.localState, childWorldFrame)))
        ? prior : undefined;
      let retained: ICachedChild | undefined = usable?.contentKey === contentKey ? usable : undefined;
      let paint: Pick<ICachedChild, "paintKey" | "finishes"> | undefined =
        !dynamic && prior?.contentKey === contentKey ? prior : undefined;
      const separated = paint || dynamic ? undefined : separateFinishes(child);
      if (separated) {
        let paintKey: string | undefined = paintKeys.get(contentKey);
        if (paintKey === undefined) {
          paintKey = environmentLocalKey({
            ...serializeInputContent(child, id), source: { ...separated.source, id },
          });
          paintKeys.set(contentKey, paintKey);
        }
        const before = prior?.paintKey === paintKey ? prior.finishes : undefined;
        const finishes = new Map<string, IVisualFinish>();
        const changed = new Map<string, IPaint>();
        for (const [name, row] of separated.paints) {
          const old: IVisualFinish | undefined = before?.get(name);
          const key: IVisualFinish = visualFinishKey(row.finish, old)!;
          finishes.set(name, key);
          if (key !== old) changed.set(qualifyId(input.source.id, [...layoutSpec.path, name]), row);
        }
        paint = { paintKey, finishes };
        if (usable && before && !usable.localFaults.length) {
          const localState: IEnvironmentState = repaintEntries(usable.localState, changed,
            ({ entryId }) => qualifyId(input.source.id, [...layoutSpec.path, entryId]), counts);
          // A terrain is always laid out in the world, so a projection differs in no painted row.
          const worldState: IEnvironmentState = usable.isWorldState
            ? localState : { ...usable.worldState, drawings: localState.drawings };
          retained = { ...usable, contentKey, localState, worldState, worldDrawings: worldState.drawings };
        }
      }
      if (retained) retained = rebindLooks(retained, looks, counts);
      let cached: ICachedChild;
      if (retained?.frameKey === frameKey) {
        cached = retained;
      } else if (retained) {
        ++counts.framesEvaluated;
        cached = projectChildToWorld(
          pathKey, layoutSpec.path, contentKey, frameKey, childWorldFrame,
          retained.localState, retained.localFaults, retained.shareable, retained.looks, digest,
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
              definitions.set(candidate.contentKey + "|" + candidate.looks.key, candidate);
        }
        const definitionKey: string = contentKey + "|" + looks.key;
        const shared = direct ? undefined : definitions?.get(definitionKey);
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
          ? wrapChildWorldState(pathKey, layoutSpec.path, dynamic ? null : contentKey, frameKey, childWorldFrame,
              state, faults, looks)
          // The rows of a shared definition show the models of the occurrence it was made for.
          : projectChildToWorld(pathKey, layoutSpec.path, contentKey, frameKey,
              childWorldFrame, state, faults, shareable, shared?.looks ?? looks, digest);
        if (!shared && shareable) definitions?.set(definitionKey, cached);
      }

      if (paint && (cached.paintKey !== paint.paintKey || cached.finishes !== paint.finishes))
        cached = { ...cached, paintKey: paint.paintKey, finishes: paint.finishes };
      return { cached, frameFaults };
    }

    // 2. Top-level entries: mirror production environmentLayout two-phase resolution
    // (draft anchor/dependency resolution first, then declaration-ordered lowering/faults).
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
          nextElements.set(id, layConnected(id, {
            from: startFrame,
            to: endFrame,
            stops,
            anchors: ownAnchors,
            frameOf: (path) => resolvedAnchors.get(JSON.stringify(path)),
            fixtures: resolvedFixtures,
            landings: resolvedLandings,
          }));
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
        settle(id, trace, placing, layPlaced(id, parentFrame, offset));
      } catch (error) {
        const faults = environmentFaults(error, ["entries", id, "content"]);
        if (faults[0]) failedOrigins.set(id, faults[0]);
        for (const fault of faults) trace.push(fault);
      }
    }

    /** Lay one passage between ends that already stand, or take the one that has them. */
    function layConnected(id: string, way: environmentLayout.IApartWay): ICachedElement {
      const entry = entryById.get(id)!;
      if (entry.type !== "connect") throw new EnvironmentFault(["entries", id], "Expected a passage");
      const body = entry.content;
      const { from, to, anchors, frameOf, fixtures, landings } = way;
      const fromFixture = pathValue(fixtures, body.from) ?? null;
      const toFixture = pathValue(fixtures, body.to) ?? null;
      const clearOf = (
        path: IAutoMovieEnvironmentAnchor["path"], fixture: IEnvironmentState.IFixture | null,
      ): (IAutoMovieRigidTransform | null)[] | null =>
        fixture?.stops === null
          ? (["left", "right", "head"] as const).map((side) => frameOf([...path, "clear", side]) ?? null)
          : null;
      const prev = previous?.elements.get(id);
      const finish = readEnvironmentFinish(body);
      const stops = way.stops.map((s) => s ?? null);
      const ownFrame: IAutoMovieRigidTransform = anchors[0]!.frame;
      const structuralKey: string = environmentLocalKey({
        type: "connect",
        id,
        scope: input.scope,
        layerFrame: layerFrame ?? null,
        from,
        to,
        stops,
        fromFixture,
        toFixture,
        fromClear: clearOf(body.from, fromFixture),
        toClear: clearOf(body.to, toFixture),
        fromLanding: landings.get(qualifyId(input.source.id, body.from)) ?? null,
        toLanding: landings.get(qualifyId(input.source.id, body.to)) ?? null,
        content: stripVisualFinish(body, finish),
      });
      const appearanceKey = visualFinishKey(finish, prev?.appearanceKey);
      const frameKey: string = environmentLocalKey({ ownFrame, startFrame: from, endFrame: to, stops });
      if (prev && !prev.failed && prev.structuralKey === structuralKey && prev.frameKey === frameKey)
        return prev.appearanceKey === appearanceKey
          ? prev
          : updateAppearanceOnly(prev, appearanceKey, finish, counts);

      // Lower this single connect entry directly with production layPassage (no synthetic stand-ins).
      ++counts.framesEvaluated;
      ++counts.elementsLowered;
      const findings: IEntryFinding[] = [];
      const lowered: IEnvironmentState = lowerConnectEntry(
        input, id, detachModelData<IAutoMovieEnvironmentPassage>(body), way, layerFrame, digest,
        (fault) => { findings.push({ fault, step: "content", fatal: false }); },
      );
      counts.collisionsEvaluated += lowered.collisions.length;
      counts.supportsEvaluated += lowered.patches.length;
      counts.routesEvaluated += lowered.links.length;
      counts.appearancesEvaluated += lowered.drawings.length;
      return buildElementRecord(
        id,
        structuralKey,
        appearanceKey,
        frameKey,
        null,
        ownFrame,
        lowered,
        findings,
        // A way places no model of its own.
        looksOf([]),
      );
    }

    /** Lay one placed entry by itself at a known place, or take what already stands or can be moved there. */
    function layPlaced(
      id: string, parentFrame: IAutoMovieRigidTransform, offset: IAutoMovieRigidTransform,
    ): ICachedElement {
      const entry = entryById.get(id)!;
      if (entry.type === "connect") throw new EnvironmentFault(["entries", id], "Expected a placed content");
      const by = entry.place?.by;
      const parentAnchorPath = entry.place?.on ?? null;
      const retained = previous?.elements.get(id);
      // Reparenting can leave the frame unchanged. Retain the geometry but
      // keep the new literal dependency for the next edit.
      const priorPath = retained?.parentAnchorPath;
      let prev: ICachedElement | undefined = retained && priorPath !== parentAnchorPath &&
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
      const models = input.models.next.get(id);
      const looks: ILooks = treeLooks(models);
      const structuralKey: string = environmentLocalKey({
        id,
        scope: input.scope,
        // A tilted site gives its supports and spaces a frame of their own.
        layerFrame: layerFrame ?? null,
        ...(postures && { postures: Array.from(postures, ([key, { sample }]) => [key, sample.state]) }),
        seed: input.source.seed ?? null,
        by: by ?? null,
        // A sampled pose makes a scene of its own, which has no counterpart in another look.
        models: serializeModelTree(models, postures !== undefined),
        unavailable: missing,
        content: stripVisualFinish(entry.content, finish),
      });
      const appearanceKey = visualFinishKey(finish, prev?.appearanceKey);
      // The body stands as it is while its models change their looks alone.
      if (prev?.structuralKey === structuralKey) prev = rebindLooks(prev, looks, counts);

      // Case A: Exact cache hit (neither frame, geometry, models, `by`, nor finish changed).
      if (
        prev &&
        prev.structuralKey === structuralKey &&
        prev.frameKey === worldFrame &&
        prev.appearanceKey === appearanceKey
      ) return prev;

      // Case B: Visual finish-only edit (frame, geometry, models, `by`, physical material unchanged -> 0 collision/support/route work).
      if (prev && !prev.failed && prev.structuralKey === structuralKey && prev.frameKey === worldFrame)
        return updateAppearanceOnly(prev, appearanceKey, finish, counts);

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
        const moved: ICachedElement = projectElementToWorld(
          id,
          structuralKey,
          appearanceKey,
          parentAnchorPath,
          worldFrame,
          prev.localState,
          prev.findings,
          prev.looks,
          digest,
        );
        return prev.things ? { ...moved, things: prev.things } : moved;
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
              ...(by ? { by } : {}),
            },
          }
        : {
            ...entry,
            ...(by ? { place: { by } } : { place: undefined }),
          };
      const products: environmentLayout.IProducts = {
        things: new Map(), ...(directWorld && { parent: parentFrame }),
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
            frame: directWorld ? rootFrame : environmentFrame(),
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
        products,
      );
      counts.collisionsEvaluated += localState.collisions.length;
      counts.supportsEvaluated += localState.patches.length;
      counts.routesEvaluated += localState.links.length;
      counts.appearancesEvaluated += localState.drawings.length;

      const made: ICachedElement = directWorld
        ? buildElementRecord(
            id,
            structuralKey,
            appearanceKey,
            worldFrame,
            parentAnchorPath,
            worldFrame,
            localState,
            findings,
            looks,
          )
        : projectElementToWorld(
            id,
            structuralKey,
            appearanceKey,
            parentAnchorPath,
            worldFrame,
            localState,
            findings,
            looks,
            digest,
          );
      return products.things.size ? { ...made, things: products.things } : made;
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

    // A retained layout object of an entry survives a repaint, but a new
    // lowering or projection gives it a new object. Require the same order
    // both in the declaration and in fixture resolution. Changes to parent
    // paths still publish the current dependency table for subsequent edits.
    const independent: boolean = !nextChildren.size;
    const selectionKey: string | undefined = input.source.lightSets?.length
      ? environmentLocalKey(input.source.lightSets) : undefined;
    const previousScope = previous?.state.layout.scope;
    if (independent && previous?.independentOrder &&
      previous.ruleKey === ruleKey && previous.selectionKey === selectionKey &&
      previous.independentOrder.length === declarationOrder.length &&
      previous.faults.length === 0 && !rootFaults.length && !draftFaults.length &&
      previousScope !== undefined && previousScope.length === input.scope.length &&
      input.scope.every((part, i) => part === previousScope[i]) &&
      declarationOrder.length === nextElements.size &&
      declarationOrder.every((id, i) => previous!.independentOrder![i] === id)) {
      const prior = previous.elements.keys();
      let retained = true;
      let changed = false;
      for (const [id, current] of nextElements) {
        const before = previous.elements.get(id);
        if (prior.next().value !== id || !before || current.failed ||
          current.worldState.layout !== before.worldState.layout) {
          retained = false;
          break;
        }
        changed ||= current.worldDrawings !== before.worldDrawings ||
          current.worldState.terrain !== before.worldState.terrain;
      }
      if (retained) {
        const state = changed ? {
          ...previous.state,
          drawings: declarationOrder.flatMap((id) => nextElements.get(id)!.worldDrawings),
          terrain: declarationOrder.flatMap((id) => nextElements.get(id)!.worldState.terrain),
        } : previous.state;
        return {
          ...previous,
          state,
          drawings: state.drawings,
          elements: nextElements,
          counts,
          overlapsOf: previous.overlapIndex.bind(null, counts),
        };
      }
    }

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
    const things: environmentLayout.IProducts["things"] | undefined =
      ruleKey === undefined ? undefined : new Map();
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
        if (things && el.things)
          for (const [key, binding] of el.things) things.set(key, binding);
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
    let rootRules: IRootRules | undefined;
    if (things) {
      // Only the placed models and intrinsic laws feed this calculation.
      // Unrelated emitters, drawings and rigid moves can retain the rows.
      const isolated: boolean = !mechanism.joints.length && !mechanism.laws.length;
      const prior: IRootRules | undefined = previous?.rootRules;
      let same: boolean = isolated && prior !== undefined &&
        previous?.ruleKey === ruleKey && prior.things.size === things.size;
      if (same && prior)
        for (const [id, binding] of things)
          if (prior.things.get(id) !== binding) {
            same = false;
            break;
          }
      if (same && prior && previous) {
        for (let i: number = 0; i < prior.joints; ++i)
          mechanism.joints.push(previous.mechanism.joints[i]!);
        for (let i: number = 0; i < prior.laws; ++i)
          mechanism.laws.push(previous.mechanism.laws[i]!);
        for (const fault of prior.faults) faults.push(fault);
        rootRules = prior;
      } else {
        const first: number = faults.length;
        applyLayoutCouplings(input.source, { mechanism },
          (path) => qualifyId(input.source.id, path), things, [],
          (fault) => { if (!fault.told) faults.push(fault); });
        if (isolated) rootRules = {
          things, joints: mechanism.joints.length, laws: mechanism.laws.length,
          faults: faults.slice(first),
        };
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
    // The digest, span checks and index comparison all need the same boxes.
    // Walk the digest rows in the entry and child order used to append them.
    const keys = placementKeys(placements);
    let start = 0;
    for (const id of declarationOrder) {
      const entry = nextElements.get(id);
      if (!entry || entry.failed) continue;
      const end = start + entry.worldPlacements.length;
      checkPlacementSpans(keys, entry.localState.extents, reportSpan, [], start, end);
      start = end;
    }
    for (const child of nextChildren.values()) {
      const end = start + child.worldPlacements.length;
      checkPlacementSpans(keys, child.localState.extents, reportSpan, ["space", ...child.path, "layout"], start, end);
      start = end;
    }

    // Repainting can replace drawings alone. Reuse the world key only
    // when the complete ordered collision sequence survived by identity.
    const worldKey = previous && previous.collisions.length === collisions.length &&
      collisions.every((row, i) => row === previous!.collisions[i])
      ? previous.state.worldKey
      : digest(collisions);
    const assembledState: IEnvironmentState = publishEnvironmentLayout({
      layout: { id: input.source.id, scope: input.scope, placements, spaces, key: "" },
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
    }, digest, worldKey, keys);

    // The index reads only the name and the box of a row, which a change of look keeps.
    const overlapIndex = previous && previous.placements.length === placements.length &&
      keys.every(({ id, bounds }, i) => {
        const row = previous!.placements[i]!;
        return row.id === id && row.bounds === bounds;
      })
      ? previous.overlapIndex
      : prepareOverlapIndex(placements);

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
      ...(independent && { independentOrder: declarationOrder }),
      ...(ruleKey !== undefined && { ruleKey }),
      ...(selectionKey !== undefined && { selectionKey }),
      ...(rootRules && { rootRules }),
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

/** Whether a child declares what only the enclosing layout can finish. */
function dependsOnParent({ source, spaceLinks }: IEnvironmentInput): boolean {
  return Boolean(source.links?.length || spaceLinks?.length || source.openings?.length) ||
    source.entries.some(({ content }) =>
      (content.type === "object" && content.prop !== undefined) || content.type === "enclosed" ||
      hasFurnishingProps(content) ||
      (content.type === "terrain" && Boolean(content.borders?.length)));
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

/**
 * Give each joint sample to the entry that owns it, and answer with those that no single
 * entry can take up, such as a moving frame.
 */
function takeEntryPoses(
  { source, postures }: IEnvironmentInput,
  poses?: EntryPoses,
): ReadonlyMap<string, IEnvironmentInput.IPosture> {
  const pending: Map<string, IEnvironmentInput.IPosture> = new Map(postures);
  for (const { id, content } of source.entries) {
    if (!pending.size) break;
    const take = (path: readonly string[]): void => {
      const key = qualifyId(source.id, path);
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
  return pending;
}

function requiresFullLayoutFallback(
  input: IEnvironmentInput,
  unmatched: ReadonlyMap<string, IEnvironmentInput.IPosture> = takeEntryPoses(input),
): boolean {
  // Only the owning entry receives its joint samples. Any unmatched path or
  // moving frame may drive a relation in another layout and needs the full join.
  if (unmatched.size) return true;
  // Lower intersecting entry namespaces together so that only the first owner
  // publishes a frame, a drawable and a collision shape for the shared path.
  if (hasAmbiguousNames(input) || circularEntries(input).size) return true;
  // Child parts, ways and independent furnishings are lowered by the child.
  // Only dependencies finalized in the parent need the combined layout.
  if (input.layouts?.some((layout) => dependsOnParent(layout.input))) return true;
  if (input.kinds?.size && input.source.entries.some(({ content }) => input.kinds!.has(content.type)))
    return true;
  if (input.parts?.length || input.ways?.length) return true;
  if (
    // Without root entries there is no element work to separate from selection.
    (!input.source.entries.length && input.source.lightSets?.length) ||
    input.source.openings?.length ||
    input.source.links?.length ||
    input.spaceLinks?.length ||
    input.spaceStationAnchors?.length ||
    input.spaceStations?.length
  ) return true;
  return input.source.entries.some(joinsOtherEntries);
}

/** The models that a layout shows, in one order for every input of the same structure. */
interface ILooks {
  readonly key: string;
  readonly models: readonly IEnvironmentInput.IModel[];
}

function looksOf(models: readonly IEnvironmentInput.IModel[]): ILooks {
  return { key: JSON.stringify(models.map(({ publication }) => publication.key)), models };
}

function treeLooks(tree: IPathTree<string, IEnvironmentInput.IModel> | undefined): ILooks {
  const models: IEnvironmentInput.IModel[] = [];
  collectTreeModels(tree, models);
  return looksOf(models);
}

/**
 * `shown` names the models that the rows of a retained child were made with, and `kept` those
 * of a retained entry by its qualified id.
 */
function inputLooks(
  input: IEnvironmentInput,
  shown?: (layout: IEnvironmentInput.ILayout) => ILooks["models"] | undefined,
  kept?: (owner: string) => ILooks["models"] | undefined,
): ILooks {
  const models: IEnvironmentInput.IModel[] = [];
  collect(input, input.source.id, []);
  return looksOf(models);

  function collect(source: IEnvironmentInput, id: string, path: readonly string[]): void {
    const { value, next } = source.models;
    if (value) collectTreeModels({ value, next: new Map() }, models);
    for (const [entry, tree] of sortedRows(next)) {
      const rows: ILooks["models"] | undefined = kept?.(qualifyId(id, [...path, entry]));
      if (rows) for (const model of rows) models.push(model);
      else collectTreeModels(tree, models);
    }
    for (const { model } of source.parts ?? []) collectTreeModels({ value: model, next: new Map() }, models);
    for (const layout of source.layouts ?? []) {
      const rows: ILooks["models"] | undefined = shown?.(layout);
      if (rows) for (const model of rows) models.push(model);
      // A child files its rows under the id of the layout that holds it.
      else collect(layout.input, source.source.id, layout.path);
    }
  }
}

/**
 * Show the present looks on a layout whose structure stands. The answer is `undefined`
 * where a row has no counterpart, and the layout is then made anew.
 */
function rebindLooks<T extends {
  readonly looks: ILooks;
  readonly localState: IEnvironmentState;
  readonly worldState: IEnvironmentState;
  readonly worldPlacements: readonly IAutoMovieEnvironment.IPlacement[];
  readonly worldDrawings: IEnvironmentState["drawings"];
}>(prev: T, looks: ILooks, counts: environmentElementResults.IWorkCounts): T | undefined {
  if (prev.looks.key === looks.key) return prev;
  const binding = prepareLookBinding(prev.looks.models, looks.models);
  const localState: IEnvironmentState | null | undefined = binding?.state(prev.localState);
  if (!binding || !localState) return undefined;
  const worldState: IEnvironmentState | null = prev.worldState === prev.localState
    ? localState : binding.state(prev.worldState);
  if (!worldState) return undefined;
  const worldPlacements = prev.worldPlacements === prev.worldState.layout.placements
    ? worldState.layout.placements : binding.placements(prev.worldPlacements);
  if (!worldPlacements) return undefined;
  counts.appearancesEvaluated += countReplaced(prev.worldDrawings, worldState.drawings);
  return {
    ...prev,
    looks: { key: looks.key, models: binding.models },
    localState,
    worldState,
    worldPlacements,
    worldDrawings: worldState.drawings,
  };
}

function countReplaced<T>(before: readonly T[], after: readonly T[]): number {
  let count: number = 0;
  for (const [i, row] of after.entries()) if (row !== before[i]) ++count;
  return count;
}

/** Whether a host of this layout can lose material after its solids were made. */
function cutsHosts({ source }: IEnvironmentInput): boolean {
  return Boolean(source.openings?.length) ||
    source.entries.some(({ content }) => content.type === "enclosed");
}

/** A sampled pose and a practical light's socket read the materials of the models that they name. */
function readsLooks({ postures, source }: IEnvironmentInput): boolean {
  return Boolean(postures?.size) || source.entries.some(({ content }) =>
    content.type === "light" && content.practical !== undefined);
}

function serializePart(part: IEnvironmentInput.IPart, complete: boolean): unknown {
  return {
    path: part.path,
    frame: part.frame,
    opening: part.opening,
    openingJoints: part.openingJoints,
    ...(part.installation && { installation: installationKey(part.installation) }),
    iterations: part.iterations,
    model: serializeModelResource(part.model, complete),
  };
}

/** The structure of an input, and with `complete` also the looks of its models. */
function serializeInputContent(
  input: IEnvironmentInput,
  id: string = input.source.id,
  complete: boolean = readsLooks(input),
): object {
  return {
    source: { ...stripFrame(input.source), id },
    scope: input.scope,
    models: serializeModelTree(input.models, complete),
    unavailable: input.unavailable ?? null,
    parts: input.parts ? input.parts.map((part) => serializePart(part, complete)) : null,
    ways: input.ways?.map(({ path, track, sections }) => ({
      path, track, sections: sections.map(({ source }) => source),
    })) ?? null,
    spaceLinks: input.spaceLinks ?? null,
    spaceStationAnchors: input.spaceStationAnchors ?? null,
    spaceStations: input.spaceStations ?? null,
    layouts: input.layouts ? input.layouts.map((layout) => serializeLayout(layout, complete)) : null,
  };
}

/** The postures of an enclosing layout reach its children, so its demand for looks does too. */
function serializeLayout(
  { path, iterations, frame, input }: IEnvironmentInput.ILayout,
  complete: boolean,
  source?: object,
): unknown {
  return {
    path,
    iterations,
    frame: frame ?? null,
    input: {
      ...serializeInputContent(input, input.source.id, complete || readsLooks(input)),
      ...(source && { source }),
    },
  };
}

type Finish = IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>;

interface IPaint {
  readonly finish: Finish;
  /** A building paints only the materials that state none of their own. */
  readonly building: boolean;
}

/** Take the finishes off the entries of a layout whose generated rows each belong to one entry. */
function separateFinishes(input: IEnvironmentInput): {
  readonly paints: ReadonlyMap<string, IPaint>;
  readonly source: object;
} | undefined {
  if (input.layouts?.length || input.ways?.length || cutsHosts(input)) return undefined;
  const source = stripFrame(input.source);
  const paints = new Map<string, IPaint>();
  const seen = new Set<string>();
  const entries: unknown[] = source.entries.map((entry) => {
    // The first declaration owns the generated material, even on a duplicate.
    if (!entry.id.trim() || seen.has(entry.id)) return entry;
    seen.add(entry.id);
    const finish: Finish | null = readEnvironmentFinish(entry.content);
    if (!finish) return entry;
    paints.set(entry.id, { finish, building: entry.content.type === "building" });
    return { ...entry, content: stripVisualFinish(entry.content, finish) };
  });
  return paints.size ? { paints, source: { ...source, entries } } : undefined;
}

/** Paint the generated rows of the given owners. A placed model keeps its own look. */
function repaintEntries(
  state: IEnvironmentState,
  paints: ReadonlyMap<string, IPaint>,
  ownerOf: (row: IAutoMovieEnvironment.IPlacement) => string,
  counts: environmentElementResults.IWorkCounts,
): IEnvironmentState {
  if (!paints.size) return state;
  const owned = new Map<string, IPaint>();
  for (const row of state.layout.placements) {
    if (row.model !== null) continue;
    const paint: IPaint | undefined = paints.get(ownerOf(row));
    if (paint) owned.set(row.id, paint);
  }
  const drawings: IEnvironmentState["drawings"] = state.drawings.map((draw) => {
    const paint: IPaint | undefined = owned.get(draw.placement);
    return paint
      ? recolorDrawing(draw, paint.finish, paint.building ? state.buildingFinish : undefined)
      : draw;
  });
  const terrain: IEnvironmentState["terrain"] = state.terrain.map((row) => {
    const paint: IPaint | undefined = paints.get(row.placement);
    return paint
      ? { ...row, finish: detachModelData<IAutoMovieEnvironmentFinish>(paint.finish) }
      : row;
  });
  counts.appearancesEvaluated += countReplaced(state.drawings, drawings);
  return { ...state, drawings, terrain };
}

/** Parent products that cannot change a world placement or collision solid. */
interface IJoinedSelection {
  readonly physical: string;
  readonly rules: string | undefined;
  readonly emitters: string | undefined;
  readonly selection: string | undefined;
  readonly finishes: ReadonlyMap<string, IVisualFinish>;
  /** The finishes of child entries under their qualified ids. */
  readonly childFinishes: ReadonlyMap<string, IVisualFinish>;
  readonly looks: ILooks;
}

/** The untouched rows on both sides of the root's declaration-dependent rows. */
interface IJoinedBase {
  readonly deferred: environmentLayout.IDeferred;
  readonly things: environmentLayout.IProducts["things"];
  readonly mechanism: IEnvironmentState.IMechanism;
  readonly sets: IEnvironmentState["sets"];
  readonly lights: IEnvironmentState["lights"];
}

interface IJoinedProducts {
  readonly base: IJoinedBase;
  readonly keys: IJoinedSelection;
  /** The models that the rows show, which can be older objects of the selected looks. */
  readonly looks: ILooks;
  readonly mechanism: IEnvironmentState.IMechanism;
  readonly sets: IEnvironmentState["sets"];
  readonly lights: IEnvironmentState["lights"];
  readonly ruleFaults: readonly EnvironmentFault[];
  readonly lightFaults: readonly EnvironmentFault[];
  readonly setFaults: readonly EnvironmentFault[];
  readonly faults: readonly EnvironmentFault[];
}

function selectJoinedProducts(
  input: IEnvironmentInput,
  rules: string | undefined,
  previous?: IJoinedProducts,
): IJoinedSelection {
  const { couplings: _rules, lightSets, ...source } = stripFrame(input.source);
  const finishes: Map<string, IVisualFinish> = new Map();
  const childFinishes: Map<string, IVisualFinish> = new Map();
  const looks: ILooks = inputLooks(input);
  const complete: boolean = Boolean(input.postures?.size);
  const emitters: unknown[] = [];
  const seen: Set<string> = new Set();
  const entries: unknown[] = source.entries.map((entry) => {
    // The first declaration owns the generated material, even on a duplicate.
    if (!entry.id.trim() || seen.has(entry.id)) return entry;
    seen.add(entry.id);
    if (entry.content.type === "light") {
      const { light, practical, ...content } = entry.content;
      emitters.push([entry.id, light, practical]);
      return { ...entry, content };
    }
    const finish = readEnvironmentFinish(entry.content);
    if (!finish) return entry;
    finishes.set(entry.id, visualFinishKey(finish, previous?.keys.finishes.get(entry.id))!);
    return { ...entry, content: stripVisualFinish(entry.content, finish) };
  });
  // Entries that share a name with another owner stand only as laid out together.
  const separable: boolean = !hasAmbiguousNames(input);
  const layouts: unknown[] | null = input.layouts?.map((layout) => {
    const separated = separable ? separateFinishes(layout.input) : undefined;
    for (const [id, { finish }] of separated?.paints ?? []) {
      const owner: string = qualifyId(input.source.id, [...layout.path, id]);
      childFinishes.set(owner, visualFinishKey(finish, previous?.keys.childFinishes.get(owner))!);
    }
    return serializeLayout(layout, complete, separated?.source);
  }) ?? null;
  return {
    physical: environmentLocalKey({
      ...(input.postures && { postures: Array.from(input.postures, ([id, { sample, frame, slide }]) =>
        [id, sample.state, frame, slide]) }),
      frame: input.source.frame ?? null,
      content: {
        ...serializeInputContent({ ...input, layouts: undefined }, input.source.id, complete),
        source: { ...source, entries }, layouts,
      },
    }),
    rules,
    // A socket names a material of the model that holds it.
    emitters: emitters.length
      ? environmentLocalKey(readsLooks(input) ? [emitters, looks.key] : emitters) : undefined,
    selection: lightSets?.length ? environmentLocalKey(lightSets) : undefined,
    finishes,
    childFinishes,
    looks,
  };
}

/** Bind only the changed root products. Child rules stay outside the root's joint scope. */
function joinProducts(
  input: IEnvironmentInput,
  keys: IJoinedSelection,
  base: IJoinedBase,
  looks: ILooks,
  state: IEnvironmentState,
  previous?: IJoinedProducts,
): IJoinedProducts {
  const { deferred, things } = base;
  const { source } = input;
  let mechanism: IEnvironmentState.IMechanism = base.mechanism;
  let ruleFaults: readonly EnvironmentFault[] = [];
  if (previous && previous.keys.rules === keys.rules) {
    mechanism = previous.mechanism;
    ruleFaults = previous.ruleFaults;
  } else if (deferred.native.length || source.couplings?.length) {
    const faults: EnvironmentFault[] = [];
    const { joints, laws } = base.mechanism;
    mechanism = {
      ...base.mechanism,
      joints: joints.slice(0, deferred.joints),
      laws: laws.slice(0, deferred.laws),
    };
    applyLayoutCouplings(source, { mechanism }, (path) => qualifyId(source.id, path),
      things, deferred.native, (fault) => { if (!fault.told) faults.push(fault); });
    for (let i: number = deferred.joints; i < joints.length; ++i)
      mechanism.joints.push(joints[i]!);
    for (let i: number = deferred.laws; i < laws.length; ++i)
      mechanism.laws.push(laws[i]!);
    ruleFaults = faults;
  }

  const sameLights: boolean = previous !== undefined && previous.keys.emitters === keys.emitters;
  let lights: IEnvironmentState["lights"] = base.lights;
  let lightFaults: readonly EnvironmentFault[] = [];
  if (previous && sameLights) {
    lights = previous.lights;
    lightFaults = previous.lightFaults;
  } else if (keys.emitters !== undefined) {
    const issues: EnvironmentFault[] = [];
    lights = [];
    const local: IEnvironmentState = {
      ...state, lights, sets: [], anchors: deferred.anchors,
      layout: { ...state.layout, placements: state.layout.placements.slice(0, deferred.placements) },
    };
    environmentLights({ ...source, lightSets: undefined }, local,
      (fault) => { issues.push(fault); }, undefined, 1,
      (id, part) => things.get(id)?.model.fixed.includes(part) ?? false);
    for (const light of base.lights) lights.push(light);
    lightFaults = issues;
  }

  let sets: IEnvironmentState["sets"] = base.sets;
  let setFaults: readonly EnvironmentFault[] = [];
  if (previous && sameLights && previous.keys.selection === keys.selection) {
    sets = previous.sets;
    setFaults = previous.setFaults;
  } else if (source.lightSets?.length) {
    const issues: EnvironmentFault[] = [];
    const emitters: Map<string, IEnvironmentState["lights"][number]> = new Map();
    for (let i: number = 0; i < lights.length - base.lights.length; ++i) {
      const emitter = lights[i]!;
      emitters.set(emitter.light.id, emitter);
    }
    sets = [];
    selectLightSets(source, sets, emitters, (fault) => { issues.push(fault); });
    for (const set of base.sets) sets.push(set);
    setFaults = issues;
  }

  // Host fills are present when binding. Their findings follow the root's
  // rule, practical light and light selection findings in that order.
  const { faults: original, couplingAt } = deferred;
  const faults: readonly EnvironmentFault[] =
    ruleFaults.length || lightFaults.length || setFaults.length
      ? [
          ...original.slice(0, couplingAt), ...ruleFaults, ...lightFaults,
          ...setFaults, ...original.slice(couplingAt),
        ]
      : original;
  return { base, keys, looks, mechanism, lights, sets, ruleFaults, lightFaults, setFaults, faults };
}

/**
 * A finish changes only generated materials and the terrain's default finish, and the look
 * of a model only the rows that show it. The answer is `undefined` where a row shows a
 * changed form of its model, such as a cut one.
 */
function reuseJoinedProducts(
  input: IEnvironmentInput,
  keys: IJoinedSelection,
  previous: environmentElementResults.ISnapshot,
  prior: IJoinedProducts,
  digest: (value: unknown) => string,
  counts: environmentElementResults.IWorkCounts,
): environmentElementResults.ISnapshot | undefined {
  const decisions: boolean = keys.rules !== prior.keys.rules ||
    keys.emitters !== prior.keys.emitters || keys.selection !== prior.keys.selection;
  let state: IEnvironmentState = previous.state;
  let looks: ILooks = prior.looks;
  const recast: boolean = looks.key !== keys.looks.key;
  if (recast) {
    const binding = prepareLookBinding(looks.models, keys.looks.models);
    const bound: IEnvironmentState | null | undefined = binding?.state(state);
    if (!binding || !bound) return undefined;
    counts.appearancesEvaluated += countReplaced(state.drawings, bound.drawings);
    state = bound;
    looks = { key: keys.looks.key, models: binding.models };
  }
  let drawings: IEnvironmentState["drawings"] | undefined;
  let terrain: IEnvironmentState["terrain"] | undefined;
  const painted: Set<string> = new Set();
  for (const { id, content } of input.source.entries) {
    const key = keys.finishes.get(id);
    if (!key || key === prior.keys.finishes.get(id) || painted.has(id)) continue;
    painted.add(id);
    const finish = readEnvironmentFinish(content)!;
    for (const index of prior.base.deferred.built.get(id) ?? []) {
      drawings ??= state.drawings.slice();
      drawings[index] = recolorDrawing(drawings[index]!, finish,
        content.type === "building" ? state.buildingFinish : undefined);
    }
    if (content.type === "terrain") {
      const owner: string = qualifyId(input.source.id, [id]);
      const at: number | undefined = prior.base.deferred.terrain.get(owner);
      if (at !== undefined) {
        terrain ??= state.terrain.slice();
        terrain[at] = { ...terrain[at]!, finish: detachModelData<IAutoMovieEnvironmentFinish>(finish) };
      }
    }
    ++counts.appearancesEvaluated;
  }
  if (painted.size)
    state = { ...state, drawings: drawings ?? state.drawings, terrain: terrain ?? state.terrain };
  const paints = new Map<string, IPaint>();
  const depths = new Set<number>();
  for (const { path, input: child } of input.layouts ?? [])
    for (const { id, content } of child.source.entries) {
      const owner: string = qualifyId(input.source.id, [...path, id]);
      const key: IVisualFinish | undefined = keys.childFinishes.get(owner);
      if (!key || key === prior.keys.childFinishes.get(owner) || paints.has(owner)) continue;
      paints.set(owner, { finish: readEnvironmentFinish(content)!, building: content.type === "building" });
      depths.add(path.length + 1);
    }
  state = repaintEntries(state, paints, ({ id, path, entryId }) => {
    // A row of a child keeps the name of its entry, which stands right after the child's path.
    for (const depth of depths) {
      if (path[depth - 1] !== entryId) continue;
      const owner: string = qualifyId(input.source.id, path.slice(0, depth));
      if (paints.has(owner)) return owner;
    }
    return id;
  }, counts);
  const joined: IJoinedProducts = decisions
    ? joinProducts(input, keys, prior.base, looks, state, prior)
    : painted.size || paints.size || recast ? { ...prior, keys, looks } : prior;
  if (decisions || recast)
    state = publishEnvironmentLayout({
      ...state, mechanism: joined.mechanism, sets: joined.sets, lights: joined.lights,
    }, digest, state.worldKey);
  return {
    ...previous,
    joined,
    state,
    placements: state.layout.placements,
    drawings: state.drawings,
    mechanism: state.mechanism,
    faults: joined.faults,
    counts,
    overlapsOf: previous.overlapIndex.bind(null, counts),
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
  looks: ILooks,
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
    looks,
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
  elements: environmentElementResults.ISnapshot["elements"],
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
    elements,
    children,
    fullKey,
  };
}

function stripFrame(
  source: IEnvironmentInput["source"],
): Omit<IEnvironmentInput["source"], "frame"> {
  // installEnvironment evaluates sight declarations on the published layout.
  const { frame: _, sights: _sights, ...rest } = source;
  return rest;
}

function recolorDrawings(
  drawings: IEnvironmentState["drawings"],
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>,
  inherited: ReadonlyMap<string, true> | undefined,
): IEnvironmentState["drawings"] {
  return drawings.map((draw) => recolorDrawing(draw, finish, inherited));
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
  looks: ILooks,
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
    looks,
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
  looks: ILooks,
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
    looks,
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
    // The interior of a room is measured from its own anchor, so it moves with no change.
    ...(moved && localState.footprints && {
      footprints: new Map([...localState.footprints].map(([id, rings]) => [id, rings.map((ring) => ({
        boundary: ring.boundary.map(mapPoint),
        holes: ring.holes.map((hole) => hole.map(mapPoint)),
      }))] as const)),
    }),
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
  looks: ILooks,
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
    looks,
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
  { anchors: ownAnchors, stops, frameOf, fixtures, landings }: environmentLayout.IApartWay,
  layerFrame: IAutoMovieRigidTransform | undefined,
  digest: (value: unknown) => string,
  report: (fault: EnvironmentFault) => void,
): IEnvironmentState {
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  const ownLandings = new Map<string, string>();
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
    fixtures,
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
    const found = frameOf(path);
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
    landings: {
      get: (key) => ownLandings.get(key) ?? landings.get(key),
      set: (key, value) => ownLandings.set(key, value),
    },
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
