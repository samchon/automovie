import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentMechanism,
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
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import { ENVIRONMENT_KINDS } from "./ENVIRONMENT_KINDS";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { environmentMaterial } from "./environmentMaterial";
import { environmentShape } from "./environmentShape";
import { groundShape } from "./groundShape";
import { prepareGroundShapes } from "./prepareGroundShapes";
import { isUprightFrame } from "./isUprightFrame";
import { layPassage } from "./layPassage";
import { passageFrame } from "./passageFrame";
import { prepareModelBoxes } from "./prepareModelBoxes";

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
    readonly appearanceKey: string;
    readonly frameKey: string;
    readonly parentAnchorPath: readonly [string, ...string[]] | null;
    readonly frame: IAutoMovieRigidTransform;
    readonly isWorldState?: boolean;
    readonly failed: boolean;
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
    readonly worldBounds: IAutoMovieWorldBounds | null;
  }

  /** One cached child-space local layout reused across pure root-frame moves. */
  interface ICachedChild {
    readonly pathKey: string;
    readonly path: readonly string[];
    readonly contentKey: string;
    readonly frameKey: string;
    readonly frame: IAutoMovieRigidTransform;
    /** True when `localState` was lowered already at `frame` and must not be rigidly reprojected. */
    readonly isWorldState: boolean;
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
    /** Internal previous-step element tables for pure incremental next-step lowering. */
    readonly elements: ReadonlyMap<string, ICachedElement>;
    readonly children: ReadonlyMap<string, ICachedChild>;
    /** Non-null when evaluated via the complete `environmentLayout` fallback for unsupported inputs. */
    readonly fullKey: string | null;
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

    // Preserve complete production `environmentLayout` for inputs that use top-level parts, ways,
    // couplings, lightSets, furnishings, or props (guaranteeing exact tracks, mechanism, sites and
    // duplicate-path fault parity).
    if (requiresFullLayoutFallback(input)) {
      const fullKey: string = digest(serializeFullInput(input));
      if (previous && previous.fullKey === fullKey) {
        return { ...previous, counts };
      }
      const faults: EnvironmentFault[] = [];
      const fullState: IEnvironmentState = environmentLayout(input, digest, (fault) => {
        faults.push(fault);
      });
      counts.framesEvaluated = input.source.entries.length + (input.parts?.length ?? 0) + (input.ways?.length ?? 0) + (input.layouts?.length ?? 0);
      counts.elementsLowered = input.source.entries.length;
      counts.childSpacesLowered = input.layouts?.length ?? 0;
      counts.collisionsEvaluated = fullState.collisions.length;
      counts.supportsEvaluated = fullState.patches.length;
      counts.routesEvaluated = fullState.links.length;
      counts.appearancesEvaluated = fullState.drawings.length;
      return buildSnapshotFromFullState(input.source.id, fullState, faults, counts, fullKey);
    }

    const draftFaults: EnvironmentFault[] = [];
    const rootFrame: IAutoMovieRigidTransform = unitFrame(
      input.source.frame ?? environmentFrame(),
      ["frame", "rotation"],
      (fault) => { draftFaults.push(fault); },
    );
    const layerFrame: IAutoMovieRigidTransform | undefined = isUprightFrame(rootFrame)
      ? undefined
      : rootFrame;
    const rootWorld = prepareCompose(rootFrame);

    // 1. Child space layouts: reuse local room/wall/route layout when only the child's root frame moved.
    const nextChildren = new Map<string, ICachedChild>();
    const childIterations = new Map<string, readonly number[]>();
    const childAnchorMap = new Map<string, IAutoMovieRigidTransform>();
    const orderedChildFaults: EnvironmentFault[] = [];
    // Repeated occurrences share a definition for this request only. World
    // frames, findings and projected placements remain occurrence-specific.
    const signatures = new Map<IEnvironmentInput, string>();

    for (const layoutSpec of input.layouts ?? []) {
      const pathKey: string = JSON.stringify(layoutSpec.path);
      if (layoutSpec.iterations?.length) childIterations.set(pathKey, layoutSpec.iterations);
      const childWorldFrame: IAutoMovieRigidTransform = layoutSpec.frame
        ? rootWorld(layoutSpec.frame)
        : rootFrame;
      const frameKey: string = digest(childWorldFrame);
      let contentKey = layoutSpec.input.key ?? signatures.get(layoutSpec.input);
      if (contentKey === undefined) {
        contentKey = digest(serializeInputContent(layoutSpec.input));
        signatures.set(layoutSpec.input, contentKey);
      }

      const prevChild = previous?.children.get(pathKey);
      let cached: ICachedChild;

      if (prevChild && prevChild.contentKey === contentKey) {
        if (prevChild.frameKey === frameKey) {
          cached = prevChild;
        } else if (!prevChild.isWorldState && canProjectChildRigidly(prevChild.localState, childWorldFrame)) {
          // Pure move of a used child house/space lowered at origin: 1 frame evaluated, 0 rooms/walls/routes re-lowered.
          ++counts.framesEvaluated;
          cached = projectChildToWorld(
            pathKey,
            layoutSpec.path,
            contentKey,
            frameKey,
            childWorldFrame,
            prevChild.localState,
            prevChild.localFaults,
            digest,
          );
        } else {
          ++counts.framesEvaluated;
          ++counts.childSpacesLowered;
          const localFaults: EnvironmentFault[] = [];
          const worldState: IEnvironmentState = environmentLayout(
            {
              ...layoutSpec.input,
              source: { ...layoutSpec.input.source, frame: childWorldFrame },
            },
            digest,
            (fault) => {
              localFaults.push(
                new EnvironmentFault(
                  ["space", ...layoutSpec.path, "layout", ...fault.segments],
                  fault.message,
                  fault.feasible,
                  fault.fix,
                  fault.measured,
                  fault.origin,
                  fault.told,
                ),
              );
            },
            false,
            { id: input.source.id, path: layoutSpec.path },
          );
          counts.collisionsEvaluated += worldState.collisions.length;
          counts.supportsEvaluated += worldState.patches.length;
          counts.routesEvaluated += worldState.links.length;
          counts.appearancesEvaluated += worldState.drawings.length;
          cached = wrapChildWorldState(
            pathKey,
            layoutSpec.path,
            contentKey,
            frameKey,
            childWorldFrame,
            worldState,
            localFaults,
          );
        }
      } else {
        ++counts.framesEvaluated;
        ++counts.childSpacesLowered;
        const localFaults: EnvironmentFault[] = [];
        const hasNestedExtras: boolean =
          Boolean(layoutSpec.input.parts?.length) ||
          Boolean(layoutSpec.input.ways?.length) ||
          Boolean(layoutSpec.input.layouts?.length) ||
          layoutSpec.input.source.entries.some((item) =>
            item.type === "place" && (item.content.type === "terrain" || item.content.type === "light"),
          ) ||
          !isUprightFrame(childWorldFrame);
        if (hasNestedExtras) {
          // Lower directly at childWorldFrame when nested parts/ways/layouts are present so all tracks,
          // sites, mechanisms, and duplicate-path checks match production `environmentLayout` exactly.
          const worldState: IEnvironmentState = environmentLayout(
            {
              ...layoutSpec.input,
              source: { ...layoutSpec.input.source, frame: childWorldFrame },
            },
            digest,
            (fault) => {
              localFaults.push(
                new EnvironmentFault(
                  ["space", ...layoutSpec.path, "layout", ...fault.segments],
                  fault.message,
                  fault.feasible,
                  fault.fix,
                  fault.measured,
                  fault.origin,
                  fault.told,
                ),
              );
            },
            false,
            { id: input.source.id, path: layoutSpec.path },
          );
          counts.collisionsEvaluated += worldState.collisions.length;
          counts.supportsEvaluated += worldState.patches.length;
          counts.routesEvaluated += worldState.links.length;
          counts.appearancesEvaluated += worldState.drawings.length;
          cached = wrapChildWorldState(
            pathKey,
            layoutSpec.path,
            contentKey,
            frameKey,
            childWorldFrame,
            worldState,
            localFaults,
          );
        } else {
          // Lower the child once in its own local origin frame so future moves reuse every room/wall/route.
          const localState: IEnvironmentState = environmentLayout(
            {
              ...layoutSpec.input,
              source: { ...layoutSpec.input.source, frame: environmentFrame() },
            },
            digest,
            (fault) => {
              localFaults.push(
                new EnvironmentFault(
                  ["space", ...layoutSpec.path, "layout", ...fault.segments],
                  fault.message,
                  fault.feasible,
                  fault.fix,
                  fault.measured,
                  fault.origin,
                  fault.told,
                ),
              );
            },
            false,
            { id: input.source.id, path: layoutSpec.path },
          );
          counts.collisionsEvaluated += localState.collisions.length;
          counts.supportsEvaluated += localState.patches.length;
          counts.routesEvaluated += localState.links.length;
          counts.appearancesEvaluated += localState.drawings.length;
          cached = projectChildToWorld(
            pathKey,
            layoutSpec.path,
            contentKey,
            frameKey,
            childWorldFrame,
            localState,
            localFaults,
            digest,
          );
        }
      }

      nextChildren.set(pathKey, cached);
      for (const anchor of cached.worldAnchors) {
        childAnchorMap.set(JSON.stringify(anchor.path), anchor.frame);
      }
      orderedChildFaults.push(...cached.localFaults);
    }

    // 2. Top-level entries: mirror production environmentLayout two-phase resolution
    // (draft anchor/dependency resolution first, then declaration-ordered lowering/faults).
    const entryById = new Map<string, IEnvironmentInput["source"]["entries"][number]>();
    const declarationOrder: string[] = [];

    for (const entry of input.source.entries) {
      if (!entry.id.trim() || entryById.has(entry.id)) {
        draftFaults.push(new EnvironmentFault(["entries", entry.id], "Missing or duplicate entry id"));
        continue;
      }
      entryById.set(entry.id, entry);
      declarationOrder.push(entry.id);
    }

    const nextElements = new Map<string, ICachedElement>();
    const resolvedAnchors = new Map<string, IAutoMovieRigidTransform>(childAnchorMap);
    const anchorNamesByEntry = new Map<string, string[]>();
    const resolvedFixtures: IPathTree<string, IAutoMovieEnvironmentMechanism> = { next: new Map() };
    const resolvedLandings = new Map<string, string>();
    // Child layouts own their local fixture paths. Qualify those paths only at the
    // boundary where the enclosing passage requests them.
    for (const child of nextChildren.values()) {
      for (const [key, spaceId] of child.localState.landings ?? [])
        resolvedLandings.set(key, spaceId);
      mergeFixtures(child.worldState.fixtures, child.path);
    }
    const failedOrigins = new Map<string, EnvironmentFault>();
    const emitFaultsByEntry = new Map<string, readonly EnvironmentFault[]>();
    const pending = new Set<string>();
    const drafted = new Set<string>();

    function reportDraft(fault: EnvironmentFault): void {
      if (!fault.told) draftFaults.push(fault);
    }

    function attemptDraft<Value>(
      segments: readonly (string | number)[],
      operation: () => Value,
    ): Value | undefined {
      try {
        return operation();
      } catch (error) {
        for (const fault of environmentFaults(error, segments)) reportDraft(fault);
        return undefined;
      }
    }

    function requiredDraft<Value>(
      segments: readonly (string | number)[],
      operation: () => Value,
    ): Value {
      try {
        return operation();
      } catch (error) {
        throw new AggregateError(environmentFaults(error, segments));
      }
    }

    function resolveAnchor(path: readonly [string, ...string[]]): IAutoMovieRigidTransform {
      const key: string = JSON.stringify(path);
      const known = resolvedAnchors.get(key);
      if (known) return known;
      const targetId: string = path[0];
      if (pending.has(targetId)) {
        throw new EnvironmentFault(
          [],
          `Entries wait for each other: ${[...pending, targetId].join(" -> ")}`,
        );
      }
      if (entryById.has(targetId) && !drafted.has(targetId)) {
        resolveEntry(targetId);
      }
      const after = resolvedAnchors.get(key);
      if (after) return after;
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
      const alternatives = anchorNamesByEntry.get(targetId);
      throw new EnvironmentFault(
        [],
        `Unknown anchor ${key}`,
        alternatives ? { kind: "alternatives", values: alternatives } : undefined,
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

    function mergeFixtures(
      source: IPathTree<string, IAutoMovieEnvironmentMechanism>,
      prefix: readonly string[],
    ): void {
      if (source.value) pathNode(resolvedFixtures, prefix).value = source.value;
      for (const [k, child] of source.next) mergeFixtures(child, [...prefix, k]);
    }

    function resolveEntry(id: string): void {
      if (drafted.has(id)) return;
      const entry = entryById.get(id);
      if (!entry) return;
      pending.add(id);
      anchorNamesByEntry.set(id, []);
      try {
        if (entry.type === "connect") {
          const at: readonly (string | number)[] = ["entries", id];
          const body = entry.content;
          const startFrame = requiredDraft([...at, "content", "from"], () => resolveAnchor(body.from));
          const endFrame = requiredDraft([...at, "content", "to"], () => resolveAnchor(body.to));
          const stops: (IAutoMovieVector3 | undefined)[] = (body.over ?? []).map((stop, i) =>
            attemptDraft([...at, "content", "over", i], () => resolveAnchor(stop.at).position),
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

          const structuralKey: string = digest({
            type: "connect",
            id,
            layerFrame: layerFrame ?? null,
            from: startFrame,
            to: endFrame,
            stops: stops.map((s) => s ?? null),
            fromFixture,
            toFixture,
            fromClear,
            toClear,
            fromLanding,
            toLanding,
            content: stripVisualFinish(body),
          });
          const appearanceKey: string = digest(extractVisualFinish(body));
          const frameKey: string = digest({
            ownFrame,
            startFrame,
            endFrame,
            stops: stops.map((s) => s ?? null),
          });

          const prev = previous?.elements.get(id);
          if (
            prev &&
            !prev.failed &&
            prev.structuralKey === structuralKey &&
            prev.frameKey === frameKey
          ) {
            const cached = prev.appearanceKey === appearanceKey
              ? prev
              : updateAppearanceOnly(prev, appearanceKey, extractFinish(body), counts);
            nextElements.set(id, cached);
            emitFaultsByEntry.set(id, cached.localFaults);
            return;
          }

          // Lower this single connect entry directly with production layPassage (no synthetic stand-ins).
          ++counts.framesEvaluated;
          ++counts.elementsLowered;
          const localFaults: EnvironmentFault[] = [];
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
            localFaults,
          );
          counts.collisionsEvaluated += lowered.collisions.length;
          counts.supportsEvaluated += lowered.patches.length;
          counts.routesEvaluated += lowered.links.length;
          counts.appearancesEvaluated += lowered.drawings.length;

          const cached = buildElementRecord(
            id,
            structuralKey,
            appearanceKey,
            frameKey,
            null,
            ownFrame,
            false,
            lowered,
            localFaults,
          );
          nextElements.set(id, cached);
          emitFaultsByEntry.set(id, localFaults);
          return;
        }

        // Placed entry (`type: "place"`).
        const at: readonly (string | number)[] = ["entries", id];
        const placeReq = entry.place;
        const parentAnchorPath = placeReq?.on ?? null;
        // Mirror environmentLayout.ts:447-450: if `place.on` fails, report it and fall back to rootFrame
        // so the entry still stands from the origin of the site.
        const parentFrame: IAutoMovieRigidTransform = parentAnchorPath
          ? (attemptDraft([...at, "place", "on"], () => resolveAnchor(parentAnchorPath)) ?? rootFrame)
          : rootFrame;
        const offset: IAutoMovieRigidTransform = unitFrame(
          {
            position: placeReq?.offset ?? environmentFrame().position,
            rotation: placeReq?.turn ?? environmentFrame().rotation,
          },
          [...at, "place", "turn"],
          reportDraft,
        );
        const worldFrame: IAutoMovieRigidTransform = prepareCompose(parentFrame)(offset);
        const frameKey: string = digest({ worldFrame });
        const structuralKey: string = digest({
          id,
          seed: input.source.seed ?? null,
          by: placeReq?.by ?? null,
          models: serializeModelTree(input.models.next.get(id)),
          unavailable: input.unavailable?.includes(id) ?? false,
          content: stripVisualFinish(entry.content),
        });
        const appearanceKey: string = digest(extractVisualFinish(entry.content));

        const prev = previous?.elements.get(id);

        // Case A: Exact cache hit (neither frame, geometry, models, `by`, nor finish changed).
        if (
          prev &&
          prev.structuralKey === structuralKey &&
          prev.frameKey === frameKey &&
          prev.appearanceKey === appearanceKey
        ) {
          nextElements.set(id, prev);
          if (prev.failed) {
            for (const f of prev.localFaults) reportDraft(f);
            if (prev.localFaults[0]) failedOrigins.set(id, prev.localFaults[0]);
          } else {
            publishElementAnchors(id, prev.worldAnchors, prev.localState.landings);
            mergeFixtures(prev.localState.fixtures, []);
            emitFaultsByEntry.set(id, prev.localFaults);
          }
          return;
        }

        // Case B: Visual finish-only edit (frame, geometry, models, `by`, physical material unchanged -> 0 collision/support/route work).
        if (prev && !prev.failed && prev.structuralKey === structuralKey && prev.frameKey === frameKey) {
          const updated = updateAppearanceOnly(prev, appearanceKey, extractFinish(entry.content), counts);
          nextElements.set(id, updated);
          publishElementAnchors(id, updated.worldAnchors, updated.localState.landings);
          mergeFixtures(updated.localState.fixtures, []);
          emitFaultsByEntry.set(id, updated.localFaults);
          return;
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
          const moved = projectElementToWorld(
            id,
            structuralKey,
            appearanceKey,
            frameKey,
            parentAnchorPath,
            worldFrame,
            prev.localState,
            prev.localFaults,
            digest,
          );
          nextElements.set(id, moved);
          publishElementAnchors(id, moved.worldAnchors, moved.localState.landings);
          mergeFixtures(moved.localState.fixtures, []);
          emitFaultsByEntry.set(id, moved.localFaults);
          return;
        }

        // Case D: New or structurally changed element -> lower ONLY this 1 element.
        ++counts.framesEvaluated;
        ++counts.elementsLowered;
        const localFaults: EnvironmentFault[] = [];
        const directWorld: boolean =
          entry.content.type === "terrain" || entry.content.type === "light" ||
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
            unavailable: input.unavailable,
            source: {
              type: "environment",
              id: input.source.id,
              ...(input.source.seed !== undefined ? { seed: input.source.seed } : {}),
              frame: directWorld ? parentFrame : environmentFrame(),
              entries: [localEntry],
            },
          },
          digest,
          (fault) => { localFaults.push(fault); },
        );
        const failed: boolean = localState.anchors.length === 0 && localFaults.length > 0;
        counts.collisionsEvaluated += localState.collisions.length;
        counts.supportsEvaluated += localState.patches.length;
        counts.routesEvaluated += localState.links.length;
        counts.appearancesEvaluated += localState.drawings.length;

        const cached = directWorld
          ? buildElementRecord(
              id,
              structuralKey,
              appearanceKey,
              frameKey,
              parentAnchorPath,
              worldFrame,
              failed,
              localState,
              localFaults,
            )
          : projectElementToWorld(
              id,
              structuralKey,
              appearanceKey,
              frameKey,
              parentAnchorPath,
              worldFrame,
              localState,
              localFaults,
              digest,
              failed,
            );
        nextElements.set(id, cached);
        if (failed) {
          for (const f of localFaults) reportDraft(f);
          if (localFaults[0]) failedOrigins.set(id, localFaults[0]);
        } else {
          publishElementAnchors(id, cached.worldAnchors, cached.localState.landings);
          mergeFixtures(localState.fixtures, []);
          emitFaultsByEntry.set(id, localFaults);
        }
      } catch (error) {
        const faults = environmentFaults(error, ["entries", id, "content"]);
        if (faults[0]) failedOrigins.set(id, faults[0]);
        for (const fault of faults) reportDraft(fault);
      } finally {
        drafted.add(id);
        pending.delete(id);
      }
    }

    for (const id of declarationOrder) {
      resolveEntry(id);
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
    const fixtures: IEnvironmentState["fixtures"] = { next: new Map() };
    const hosts: IEnvironmentState["hosts"] = { next: new Map() };
    const tracks: IEnvironmentState["tracks"] = { next: new Map() };
    const mechanism: IEnvironmentState["mechanism"] = {
      joints: [],
      laws: [],
      slides: [],
      ways: [],
    };
    const faults: EnvironmentFault[] = [...orderedChildFaults, ...draftFaults];

    for (const id of declarationOrder) {
      const el = nextElements.get(id);
      if (el && !el.failed) {
        const ws = el.worldState;
        placements.push(...el.worldPlacements);
        spaces.push(...el.worldSpaces);
        anchors.push(...el.worldAnchors);
        collisions.push(...el.worldCollisions);
        drawings.push(...el.worldDrawings);
        patches.push(...el.worldPatches);
        grounds.push(...ws.grounds);
        lights.push(...ws.lights);
        sets.push(...ws.sets);
        terrain.push(...ws.terrain);
        if (ws.waters) waters.push(...ws.waters);
        instances.push(...ws.instances);
        props.push(...ws.props);
        portals.push(...el.worldPortals);
        links.push(...el.worldLinks);
        layers.push(...ws.layers);
        rooms.push(...ws.rooms);
        mounts.push(...ws.mounts);
        sweeps.leaves.push(...ws.sweeps.leaves);
        sweeps.obstacles.push(...ws.sweeps.obstacles);
        mergeTree(ws.fixtures, fixtures, []);
        mergeTree(ws.hosts, hosts, []);
        mergeTree(ws.tracks, tracks, []);
        mechanism.joints.push(...ws.mechanism.joints);
        mechanism.laws.push(...ws.mechanism.laws);
        mechanism.slides.push(...ws.mechanism.slides);
        mechanism.ways.push(...ws.mechanism.ways);
      }
      const emitFaults = emitFaultsByEntry.get(id);
      if (emitFaults) faults.push(...emitFaults);
    }
    for (const child of nextChildren.values()) {
      const ws = child.worldState;
      const prefix = child.path;
      const atPath = (p: readonly [string, ...string[]]): readonly [string, ...string[]] =>
        prefix.length ? [prefix[0]!, ...prefix.slice(1), ...p] : p;
      const iterations = childIterations.get(child.pathKey);
      for (const row of child.worldPlacements)
        placements.push(iterations ? { ...row, iterations: [...iterations, ...row.iterations] } : row);
      spaces.push(...child.worldSpaces);
      anchors.push(...child.worldAnchors);
      collisions.push(...child.worldCollisions);
      drawings.push(...child.worldDrawings);
      patches.push(...child.worldPatches);
      grounds.push(...ws.grounds);
      lights.push(...ws.lights);
      sets.push(...ws.sets);
      terrain.push(...ws.terrain);
      for (const water of ws.waters ?? []) waters.push({ ...water, path: atPath(water.path) });
      if (ws.regions && ws.waters?.some((water) => water.regionSpaceId !== null))
        waterRegions.push(...ws.regions);
      for (const row of ws.instances) instances.push({ ...row, path: atPath(row.path) });
      props.push(...ws.props);
      portals.push(...child.worldPortals);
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
      layers.push(...ws.layers);
      rooms.push(...ws.rooms);
      mounts.push(...ws.mounts);
      sweeps.leaves.push(...ws.sweeps.leaves);
      sweeps.obstacles.push(...ws.sweeps.obstacles);
      mergeTree(ws.fixtures, fixtures, prefix);
      mergeTree(ws.hosts, hosts, prefix);
      mergeTree(ws.tracks, tracks, prefix);
      for (const joint of ws.mechanism.joints) mechanism.joints.push({ ...joint, thing: atPath(joint.thing) });
      for (const slide of ws.mechanism.slides) mechanism.slides.push({ ...slide, car: atPath(slide.car) });
      for (const way of ws.mechanism.ways) mechanism.ways.push({ path: atPath(way.path) });
      mechanism.laws.push(...ws.mechanism.laws);
    }

    // Exact production finalizer matching environmentLayout.ts:241-274.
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

    // 4. Spatial overlap index: only reads neighbours whose AABBs overlap.
    const boundedPlacements = placements
      .filter((p): p is IAutoMovieEnvironment.IPlacement & { readonly bounds: IAutoMovieWorldBounds } => p.bounds !== null);
    const byId = new Map(boundedPlacements.map((p) => [p.id, p]));
    let spatial: ReturnType<typeof collisionIndex<typeof boundedPlacements[number]>> | undefined;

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
      overlapsOf: (placementId: string): readonly string[] => {
        const target = byId.get(placementId);
        if (!target) return [];
        spatial ??= collisionIndex(boundedPlacements);
        const nearby = spatial(target.bounds);
        counts.overlapCandidatesChecked += nearby.length;
        return nearby
          .filter((other) => other.id !== placementId)
          .map((other) => other.id);
      },
      elements: nextElements,
      children: nextChildren,
      fullKey: null,
    };
  }
}

function requiresFullLayoutFallback(input: IEnvironmentInput): boolean {
  // Posed sites may drive another entry's plane or opening in any child.
  if (input.postures?.size) return true;
  if (input.layouts?.length) {
    // Lower intersecting entry namespaces together so that only the first owner
    // publishes a frame, a drawable and a collision shape for the shared path.
    const names = new Set(input.source.entries.map(({ id }) => JSON.stringify([id])));
    for (const { path, input: child } of input.layouts) {
      // Child parts, ways and independent furnishings are lowered by the child.
      // Only dependencies finalized in the parent need the combined layout.
      if (child.source.links?.length || child.spaceLinks?.length || child.source.openings?.length ||
        child.source.entries.some(({ content }) =>
          (content.type === "object" && content.prop !== undefined) || content.type === "enclosed" ||
          (content.type === "terrain" && content.borders?.length))) return true;
      for (const { id } of child.source.entries) {
        const key = JSON.stringify([...path, id]);
        if (names.has(key)) return true;
        names.add(key);
      }
    }
  }
  if (input.kinds?.size && input.source.entries.some(({ content }) => input.kinds!.has(content.type)))
    return true;
  if (input.parts?.length || input.ways?.length) return true;
  if (
    input.source.couplings?.length ||
    input.source.lightSets?.length ||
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
        entry.content.type === "furnishing" ||
        (entry.content.type === "light" && entry.content.practical !== undefined) ||
        (entry.content.type === "object" && "part" in entry.content.model &&
          entry.content.model.copies !== undefined) ||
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
    iterations: part.iterations,
    model: serializeModelResource(part.model),
  };
}

function serializeInputContent(input: IEnvironmentInput): unknown {
  return {
    source: stripFrame(input.source),
    scope: input.scope,
    models: serializeModelTree(input.models),
    unavailable: input.unavailable ?? null,
    parts: input.parts ? input.parts.map(serializePart) : null,
    ways: input.ways ?? null,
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
    ...(input.postures && { postures: Array.from(input.postures, ([id, { sample, frame }]) =>
      [id, sample.state, frame]) }),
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
  contentKey: string,
  frameKey: string,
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
  fullKey: string,
): environmentElementResults.ISnapshot {
  const placements = fullState.layout.placements;
  const boundedPlacements = placements
    .filter((p): p is IAutoMovieEnvironment.IPlacement & { readonly bounds: IAutoMovieWorldBounds } => p.bounds !== null);
  const byId = new Map(boundedPlacements.map((p) => [p.id, p]));
  let spatial: ReturnType<typeof collisionIndex<typeof boundedPlacements[number]>> | undefined;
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
    overlapsOf: (placementId: string): readonly string[] => {
      const target = byId.get(placementId);
      if (!target) return [];
      spatial ??= collisionIndex(boundedPlacements);
      const nearby = spatial(target.bounds);
      counts.overlapCandidatesChecked += nearby.length;
      return nearby
        .filter((other) => other.id !== placementId)
        .map((other) => other.id);
    },
    elements: new Map(),
    children: new Map(),
    fullKey,
  };
}

function mergeTree<T>(
  source: IPathTree<string, T>,
  target: IPathTree<string, T>,
  prefix: readonly string[],
): void {
  if (source.value !== undefined) pathNode(target, prefix).value = source.value;
  for (const [k, child] of source.next) mergeTree(child, target, [...prefix, k]);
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

const VISUAL_FINISH_KEYS: ReadonlySet<string> = new Set([
  "color",
  "metallic",
  "roughness",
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
): unknown {
  const finish = readEnvironmentFinish(content);
  if (finish !== null) {
    const { finish: _ignored, ...rest } = content as { readonly finish?: unknown; readonly [key: string]: unknown };
    const keptFinish: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(finish)) {
      if (!VISUAL_FINISH_KEYS.has(k)) keptFinish[k] = v;
    }
    return { content: rest, finishStructural: keptFinish };
  }
  return content;
}

function extractVisualFinish(
  content: IEnvironmentInput["source"]["entries"][number]["content"],
): {
  readonly color: string;
  readonly metallic: number | null;
  readonly roughness: number | null;
} | null {
  const finish = readEnvironmentFinish(content);
  if (finish === null) return null;
  return {
    color: finish.color,
    metallic: finish.metallic ?? null,
    roughness: finish.roughness ?? null,
  };
}

function extractFinish(
  content: IEnvironmentInput["source"]["entries"][number]["content"],
): IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null {
  return readEnvironmentFinish(content);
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
  readonly appearanceKey: string;
  readonly localState: IEnvironmentState;
  readonly worldState: IEnvironmentState;
  readonly worldDrawings: IEnvironmentState["drawings"];
}>(
  prev: T,
  appearanceKey: string,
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
  const worldDrawings = recolorDrawings(prev.worldDrawings, finish, inherited);
  return {
    ...prev,
    appearanceKey,
    localState: {
      ...prev.localState,
      terrain: repaintTerrain(prev.localState),
      drawings: localDrawings,
    },
    worldState: {
      ...prev.worldState,
      terrain: repaintTerrain(prev.worldState),
      drawings: worldDrawings,
    },
    worldDrawings,
  };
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
  appearanceKey: string,
  frameKey: string,
  parentAnchorPath: readonly [string, ...string[]] | null,
  worldFrame: IAutoMovieRigidTransform,
  localState: IEnvironmentState,
  localFaults: readonly EnvironmentFault[],
  digest: (value: unknown) => string,
  failed: boolean = false,
) {
  const projected = projectStateToWorld(localState, worldFrame, [], digest);
  const firstBounds = projected.worldPlacements[0]?.bounds ?? null;
  return {
    id,
    structuralKey,
    appearanceKey,
    frameKey,
    parentAnchorPath,
    frame: worldFrame,
    isWorldState: false,
    failed,
    localState,
    localFaults,
    ...projected,
    worldBounds: firstBounds,
  };
}

function projectChildToWorld(
  pathKey: string,
  path: readonly string[],
  contentKey: string,
  frameKey: string,
  worldFrame: IAutoMovieRigidTransform,
  localState: IEnvironmentState,
  localFaults: readonly EnvironmentFault[],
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
  const compose = prepareCompose(worldFrame);
  const mapPoint = preparePoint(worldFrame);
  const mapNormal = (n: IAutoMovieVector3): IAutoMovieVector3 =>
    rotateVector(worldFrame.rotation, n);
  const withPrefix = (p: readonly [string, ...string[]]): readonly [string, ...string[]] =>
    prefix.length ? [prefix[0]!, ...prefix.slice(1), ...p] : p;

  const worldPlacements = localState.layout.placements.map((row) => {
    const frame = compose(row.frame);
    const bounds = row.bounds ? transformWorldBounds(row.bounds, worldFrame) : null;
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
    let rule = patch.rule;
    if (rule.kind === "constant") {
      if (dy !== 0) rule = { ...rule, value: rule.value + dy };
    } else if (rule.kind === "plane") {
      const up = mapNormal({ x: -rule.slopeX, y: 1, z: -rule.slopeZ });
      const slopeX: number = -up.x / up.y;
      const slopeZ: number = -up.z / up.y;
      const foot = mapPoint({ x: 0, y: rule.originHeight, z: 0 });
      rule = {
        kind: "plane",
        originHeight: foot.y - slopeX * foot.x - slopeZ * foot.z,
        slopeX,
        slopeZ,
      };
    }
    return {
      ...patch,
      rule,
      support: {
        ...patch.support,
        boundary: patch.support.boundary.map(mapPoint),
        holes: patch.support.holes.map((ring) => ring.map(mapPoint)),
      },
    };
  });
  const groundById = new Map<string, IAutoMovieEnvironmentCollisionShape>();
  for (const patch of worldPatches) {
    const shape = groundShape(patch, digest);
    groundById.set(shape.id, shape);
  }
  const worldCollisions = localState.collisions.map((c) => {
    if (c.geometry.kind === "ground") {
      return groundById.get(c.id) ?? c;
    }
    return {
      ...c,
      frame: compose(c.frame),
      bounds: transformWorldBounds(c.bounds, worldFrame),
    };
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
    obstacles: localState.sweeps.obstacles.map((obs) => ({
      ...obs,
      bounds: transformWorldBounds(obs.bounds, worldFrame),
      box: obs.box ? { ...obs.box, transform: compose(obs.box.transform) } : null,
    })),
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
  appearanceKey: string,
  frameKey: string,
  parentAnchorPath: readonly [string, ...string[]] | null,
  frame: IAutoMovieRigidTransform,
  failed: boolean,
  state: IEnvironmentState,
  faults: readonly EnvironmentFault[],
) {
  return {
    id,
    structuralKey,
    appearanceKey,
    frameKey,
    parentAnchorPath,
    frame,
    isWorldState: true,
    failed,
    localState: state,
    localFaults: faults,
    worldState: state,
    worldPlacements: state.layout.placements,
    worldAnchors: state.anchors,
    worldCollisions: state.collisions,
    worldDrawings: state.drawings,
    worldPatches: state.patches,
    worldSpaces: state.layout.spaces,
    worldPortals: state.portals,
    worldLinks: state.links,
    worldBounds: state.layout.placements[0]?.bounds ?? null,
  };
}

function qualifyId(sourceId: string, path: readonly string[]): string {
  return [sourceId, ...path]
    .map((s) => s.replaceAll("%", "%25").replaceAll("/", "%2F"))
    .join("/");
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
  if (off > UNIT_TOLERANCE || !(length > 0) || length === Infinity) {
    report(new EnvironmentFault(segments, "Turn is not a unit quaternion", undefined, undefined, length));
  }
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
  resolvedFixtures: IPathTree<string, IAutoMovieEnvironmentMechanism>,
  resolvedLandings: ReadonlyMap<string, string>,
  layerFrame: IAutoMovieRigidTransform | undefined,
  digest: (value: unknown) => string,
  faults: EnvironmentFault[],
): IEnvironmentState {
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  const placements: IAutoMovieEnvironment.IPlacement[] = [];
  const spaces: IAutoMovieEnvironment.ISpace[] = [];
  const spaceIds = new Set<string>();
  const state: IEnvironmentState = {
    layout: { id: input.source.id, scope: input.scope, placements, spaces, key: "" },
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
  const report = (fault: EnvironmentFault): void => {
    if (!fault.told) faults.push(fault);
  };
  const attempt = <Value>(segments: readonly (string | number)[], operation: () => Value): Value | undefined => {
    try {
      return operation();
    } catch (error) {
      for (const fault of environmentFaults(error, segments)) report(fault);
      return undefined;
    }
  };
  const qualify = (path: Path): string => qualifyId(input.source.id, path);
  const address = (path: Path): string => [input.source.id, ...path].join("/");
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
    state.patches.push(...kept);
    for (const patch of kept) state.collisions.push(...shapeOf(patch));
  };
  const built = (
    path: Path,
    frame: Frame,
    scene: IAutoMovieModel,
    shapes: readonly IAutoMoviePhysicalShape[],
    material?: AutoMovieModelMaterial,
    extent = restExtent(scene.parts),
  ): void => {
    const qualifiedId: string = qualify(path);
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
  return state;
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
