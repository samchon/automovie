import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentFinish,
  IAutoMovieRigidTransform,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { placedExtent } from "../family/placedExtent";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { environmentMaterial } from "./environmentMaterial";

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
    readonly localState: IEnvironmentState;
    readonly localFaults: readonly EnvironmentFault[];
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
    readonly localState: IEnvironmentState;
    readonly localFaults: readonly EnvironmentFault[];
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
    readonly faults: readonly EnvironmentFault[];
    readonly counts: IWorkCounts;
    /** Query overlapping element placements strictly through the spatial index. */
    readonly overlapsOf: (placementId: string) => readonly string[];
    /** Internal previous-step element tables for pure incremental next-step lowering. */
    readonly elements: ReadonlyMap<string, ICachedElement>;
    readonly children: ReadonlyMap<string, ICachedChild>;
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

    const rootFrame: IAutoMovieRigidTransform = input.source.frame ?? environmentFrame();
    const rootWorld = prepareCompose(rootFrame);

    // 1. Child space layouts: reuse local room/wall/route layout when only the child's root frame moved!
    const nextChildren = new Map<string, ICachedChild>();
    const childAnchorMap = new Map<string, IAutoMovieRigidTransform>();
    const orderedChildFaults: EnvironmentFault[] = [];

    for (const layoutSpec of input.layouts ?? []) {
      const pathKey: string = JSON.stringify(layoutSpec.path);
      const childWorldFrame: IAutoMovieRigidTransform = layoutSpec.frame
        ? rootWorld(layoutSpec.frame)
        : rootFrame;
      const frameKey: string = digest(childWorldFrame);
      const contentKey: string = digest({
        source: stripFrame(layoutSpec.input.source),
        scope: layoutSpec.input.scope,
      });

      const prevChild = previous?.children.get(pathKey);
      let cached: ICachedChild;

      if (prevChild && prevChild.contentKey === contentKey) {
        if (prevChild.frameKey === frameKey) {
          cached = prevChild;
        } else {
          // Pure move of a used child house/space: 1 frame evaluated, 0 rooms/walls/routes re-lowered!
          ++counts.framesEvaluated;
          cached = projectChildToWorld(
            pathKey,
            layoutSpec.path,
            contentKey,
            frameKey,
            childWorldFrame,
            prevChild.localState,
            prevChild.localFaults,
          );
        }
      } else {
        ++counts.framesEvaluated;
        ++counts.childSpacesLowered;
        const localFaults: EnvironmentFault[] = [];
        // Lower the child once in its own local origin frame so future moves reuse every room/wall/route!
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
        );
      }

      nextChildren.set(pathKey, cached);
      for (const anchor of cached.worldAnchors) {
        childAnchorMap.set(JSON.stringify(anchor.path), anchor.frame);
      }
      orderedChildFaults.push(...cached.localFaults);
    }

    // 2. Top-level entries: resolve frames in dependency order and lower ONLY entries whose
    // structural key changed, keeping finish-only edits off collision/support/route paths.
    const entryById = new Map<string, IEnvironmentInput["source"]["entries"][number]>();
    const declarationOrder: string[] = [];
    const duplicateFaults = new Map<string, EnvironmentFault[]>();

    for (const entry of input.source.entries) {
      if (!entry.id.trim() || entryById.has(entry.id)) {
        const list = duplicateFaults.get(entry.id) ?? [];
        list.push(new EnvironmentFault(["entries", entry.id], "Missing or duplicate entry id"));
        duplicateFaults.set(entry.id, list);
        continue;
      }
      entryById.set(entry.id, entry);
      declarationOrder.push(entry.id);
    }

    const nextElements = new Map<string, ICachedElement>();
    const resolvedAnchors = new Map<string, IAutoMovieRigidTransform>(childAnchorMap);
    const failedOrigins = new Map<string, EnvironmentFault>();
    const entryFaults = new Map<string, EnvironmentFault[]>();
    const pending = new Set<string>();

    function recordFault(id: string, fault: EnvironmentFault): void {
      let list = entryFaults.get(id);
      if (!list) entryFaults.set(id, list = []);
      list.push(fault);
      if (!failedOrigins.has(id)) failedOrigins.set(id, fault);
    }

    function resolveAnchor(path: readonly [string, ...string[]], requester: string): IAutoMovieRigidTransform {
      const key: string = JSON.stringify(path);
      const known = resolvedAnchors.get(key);
      if (known) return known;
      const targetId: string = path[0];
      if (pending.has(targetId)) {
        throw new EnvironmentFault(
          ["entries", requester, "place", "on"],
          `Entries wait for each other: ${[...pending, targetId].join(" -> ")}`,
        );
      }
      if (entryById.has(targetId) && !nextElements.has(targetId) && !failedOrigins.has(targetId)) {
        resolveEntry(targetId);
      }
      const after = resolvedAnchors.get(key);
      if (after) return after;
      const origin = failedOrigins.get(targetId);
      if (origin) {
        throw new EnvironmentFault(
          ["entries", requester, "place", "on"],
          `Entry ${targetId} is left out`,
          undefined,
          undefined,
          undefined,
          origin,
        );
      }
      throw new EnvironmentFault(
        ["entries", requester, "place", "on"],
        `Unknown anchor ${key}`,
      );
    }

    function resolveEntry(id: string): void {
      if (nextElements.has(id) || failedOrigins.has(id)) return;
      const entry = entryById.get(id);
      if (!entry) return;
      pending.add(id);
      try {
        if (entry.type === "connect") {
          const startFrame = resolveAnchor(entry.content.from, id);
          const endFrame = resolveAnchor(entry.content.to, id);
          const structuralKey = digest({
            type: "connect",
            from: startFrame,
            to: endFrame,
            content: stripFinish(entry.content),
          });
          const appearanceKey = digest(extractFinish(entry.content));
          const frameKey = digest({ startFrame, endFrame });
          const prev = previous?.elements.get(id);
          if (prev && prev.structuralKey === structuralKey && prev.frameKey === frameKey) {
            const cached = prev.appearanceKey === appearanceKey
              ? prev
              : updateAppearanceOnly(prev, appearanceKey, extractFinish(entry.content), counts);
            nextElements.set(id, cached);
            for (const a of cached.worldAnchors) resolvedAnchors.set(JSON.stringify(a.path), a.frame);
            return;
          }
          // Lower this single connect entry.
          ++counts.framesEvaluated;
          ++counts.elementsLowered;
          const faults: EnvironmentFault[] = [];
          const synthetic = buildSyntheticConnectState(input, entry, startFrame, endFrame, digest, faults);
          counts.collisionsEvaluated += synthetic.collisions.length;
          counts.supportsEvaluated += synthetic.patches.length;
          counts.routesEvaluated += synthetic.links.length;
          counts.appearancesEvaluated += synthetic.drawings.length;
          const cached = buildElementRecord(
            id,
            structuralKey,
            appearanceKey,
            frameKey,
            null,
            startFrame,
            synthetic,
            faults,
          );
          nextElements.set(id, cached);
          for (const a of cached.worldAnchors) resolvedAnchors.set(JSON.stringify(a.path), a.frame);
          for (const f of faults) recordFault(id, f);
          return;
        }

        // Placed entry (`type: "place"`).
        const placeReq = entry.place;
        const parentAnchorPath = placeReq?.on ?? null;
        const parentFrame: IAutoMovieRigidTransform = parentAnchorPath
          ? resolveAnchor(parentAnchorPath, id)
          : rootFrame;
        const offset: IAutoMovieRigidTransform = {
          position: placeReq?.offset ?? environmentFrame().position,
          rotation: placeReq?.turn ?? environmentFrame().rotation,
        };
        const worldFrame: IAutoMovieRigidTransform = prepareCompose(parentFrame)(offset);
        const frameKey: string = digest({ worldFrame, by: placeReq?.by ?? null });
        const structuralKey: string = digest({
          id,
          seed: input.source.seed ?? null,
          content: stripFinish(entry.content),
        });
        const appearanceKey: string = digest(extractFinish(entry.content));

        const prev = previous?.elements.get(id);

        // Case A: Exact cache hit (neither frame, geometry, nor finish changed).
        if (
          prev &&
          prev.structuralKey === structuralKey &&
          prev.frameKey === frameKey &&
          prev.appearanceKey === appearanceKey
        ) {
          nextElements.set(id, prev);
          for (const a of prev.worldAnchors) resolvedAnchors.set(JSON.stringify(a.path), a.frame);
          for (const f of prev.localFaults) recordFault(id, f);
          return;
        }

        // Case B: Finish-only edit (frame and geometry unchanged -> 0 collision/support/route work!).
        if (prev && prev.structuralKey === structuralKey && prev.frameKey === frameKey) {
          const updated = updateAppearanceOnly(prev, appearanceKey, extractFinish(entry.content), counts);
          nextElements.set(id, updated);
          for (const a of updated.worldAnchors) resolvedAnchors.set(JSON.stringify(a.path), a.frame);
          for (const f of updated.localFaults) recordFault(id, f);
          return;
        }

        // Case C: Pure rigid move (same geometry & finish, only frame moved -> 1 frame evaluated, 0 local geometry re-lowering!).
        if (
          prev &&
          prev.structuralKey === structuralKey &&
          prev.appearanceKey === appearanceKey &&
          !placeReq?.by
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
          );
          nextElements.set(id, moved);
          for (const a of moved.worldAnchors) resolvedAnchors.set(JSON.stringify(a.path), a.frame);
          for (const f of moved.localFaults) recordFault(id, f);
          return;
        }

        // Case D: New or structurally changed element -> lower ONLY this 1 element!
        ++counts.framesEvaluated;
        ++counts.elementsLowered;
        const localFaults: EnvironmentFault[] = [];
        const localEntry: IEnvironmentInput["source"]["entries"][number] = {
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
              frame: environmentFrame(),
              entries: [localEntry],
            },
          },
          digest,
          (fault) => { localFaults.push(fault); },
        );
        counts.collisionsEvaluated += localState.collisions.length;
        counts.supportsEvaluated += localState.patches.length;
        counts.routesEvaluated += localState.links.length;
        counts.appearancesEvaluated += localState.drawings.length;

        const cached = projectElementToWorld(
          id,
          structuralKey,
          appearanceKey,
          frameKey,
          parentAnchorPath,
          worldFrame,
          localState,
          localFaults,
        );
        nextElements.set(id, cached);
        for (const a of cached.worldAnchors) resolvedAnchors.set(JSON.stringify(a.path), a.frame);
        for (const f of localFaults) recordFault(id, f);
      } catch (error) {
        const fault = error instanceof EnvironmentFault
          ? error
          : new EnvironmentFault(["entries", id], error instanceof Error ? error.message : String(error));
        recordFault(id, fault);
      } finally {
        pending.delete(id);
      }
    }

    for (const id of declarationOrder) {
      resolveEntry(id);
    }

    // 3. Assemble final deterministic outputs in exact declaration order.
    const placements: IAutoMovieEnvironment.IPlacement[] = [];
    const spaces: IAutoMovieEnvironment.ISpace[] = [];
    const anchors: IAutoMovieEnvironmentAnchor[] = [];
    const collisions: IAutoMovieEnvironmentCollisionShape[] = [];
    const drawings: IEnvironmentState["drawings"][number][] = [];
    const patches: IEnvironmentState["patches"][number][] = [];
    const portals: IEnvironmentState["portals"][number][] = [];
    const links: IEnvironmentState["links"][number][] = [];
    const faults: EnvironmentFault[] = [...orderedChildFaults];

    for (const id of declarationOrder) {
      const dups = duplicateFaults.get(id);
      if (dups) faults.push(...dups);
      const el = nextElements.get(id);
      if (el) {
        placements.push(...el.worldPlacements);
        spaces.push(...el.worldSpaces);
        anchors.push(...el.worldAnchors);
        collisions.push(...el.worldCollisions);
        drawings.push(...el.worldDrawings);
        patches.push(...el.worldPatches);
        portals.push(...el.worldPortals);
        links.push(...el.worldLinks);
      }
      const errs = entryFaults.get(id);
      if (errs) faults.push(...errs);
    }
    for (const child of nextChildren.values()) {
      placements.push(...child.worldPlacements);
      spaces.push(...child.worldSpaces);
      anchors.push(...child.worldAnchors);
      collisions.push(...child.worldCollisions);
      drawings.push(...child.worldDrawings);
      patches.push(...child.worldPatches);
      portals.push(...child.worldPortals);
      links.push(...child.worldLinks);
    }

    // 4. Spatial overlap index: only reads neighbours whose AABBs overlap!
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
    };
  }
}

function stripFrame(
  source: IEnvironmentInput["source"],
): Omit<IEnvironmentInput["source"], "frame"> {
  const { frame: _, ...rest } = source;
  return rest;
}

function stripFinish(content: IEnvironmentInput["source"]["entries"][number]["content"]): unknown {
  if ("finish" in content) {
    const { finish: _, ...rest } = content;
    return rest;
  }
  return content;
}

function extractFinish(
  content: IEnvironmentInput["source"]["entries"][number]["content"],
): IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null {
  return "finish" in content ? content.finish : null;
}

function updateAppearanceOnly<T extends {
  readonly appearanceKey: string;
  readonly worldDrawings: IEnvironmentState["drawings"];
}>(
  prev: T,
  appearanceKey: string,
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null,
  counts: environmentElementResults.IWorkCounts,
): T {
  ++counts.appearancesEvaluated;
  if (!finish) return { ...prev, appearanceKey };
  const worldDrawings = prev.worldDrawings.map((draw) => ({
    ...draw,
    model: {
      ...draw.model,
      materials: draw.model.materials.map((mat) => environmentMaterial(mat.id, finish)),
    },
  }));
  return { ...prev, appearanceKey, worldDrawings };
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
) {
  const projected = projectStateToWorld(localState, worldFrame, []);
  const firstBounds = projected.worldPlacements[0]?.bounds ?? null;
  return {
    id,
    structuralKey,
    appearanceKey,
    frameKey,
    parentAnchorPath,
    frame: worldFrame,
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
) {
  const projected = projectStateToWorld(localState, worldFrame, path);
  return {
    pathKey,
    path,
    contentKey,
    frameKey,
    frame: worldFrame,
    localState,
    localFaults,
    ...projected,
  };
}

function projectStateToWorld(
  localState: IEnvironmentState,
  worldFrame: IAutoMovieRigidTransform,
  prefix: readonly string[],
) {
  const compose = prepareCompose(worldFrame);
  const mapPoint = preparePoint(worldFrame);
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
  }));
  const worldAnchors = localState.anchors.map((a) => ({
    ...a,
    path: withPrefix(a.path),
    frame: compose(a.frame),
  }));
  const worldCollisions = localState.collisions.map((c) => ({
    ...c,
    frame: compose(c.frame),
    bounds: transformWorldBounds(c.bounds, worldFrame),
  }));
  const worldPatches = localState.patches.map((patch) => ({
    ...patch,
    support: {
      ...patch.support,
      boundary: patch.support.boundary.map(mapPoint),
      holes: patch.support.holes.map((ring) => ring.map(mapPoint)),
    },
  }));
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
      ] as readonly [IAutoMovieEnvironmentAnchor["frame"]["position"], IAutoMovieEnvironmentAnchor["frame"]["position"], ...IAutoMovieEnvironmentAnchor["frame"]["position"][]],
    })),
  }));

  return {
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
    localState: state,
    localFaults: faults,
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

function buildSyntheticConnectState(
  input: IEnvironmentInput,
  entry: Extract<IEnvironmentInput["source"]["entries"][number], { readonly type: "connect" }>,
  startFrame: IAutoMovieRigidTransform,
  endFrame: IAutoMovieRigidTransform,
  digest: (value: unknown) => string,
  faults: EnvironmentFault[],
): IEnvironmentState {
  // Lower the single connect entry using synthetic anchor stubs for its two endpoints.
  const fromId = entry.content.from[0];
  const toId = entry.content.to[0];
  const stubs: IEnvironmentInput["source"]["entries"][number][] = [
    {
      type: "place",
      id: fromId,
      place: { offset: startFrame.position, turn: startFrame.rotation },
      content: { type: "mass", height: 0.01, finish: { color: "#000000" }, outline: { type: "rectangle", x: 0, z: 0, width: 0.01, depth: 0.01 } },
    },
    ...(toId !== fromId
      ? [{
          type: "place" as const,
          id: toId,
          place: { offset: endFrame.position, turn: endFrame.rotation },
          content: { type: "mass" as const, height: 0.01, finish: { color: "#000000" }, outline: { type: "rectangle" as const, x: 0, z: 0, width: 0.01, depth: 0.01 } },
        }]
      : []),
    entry,
  ];
  const full = environmentLayout(
    {
      scope: input.scope,
      models: input.models,
      source: { type: "environment", id: input.source.id, entries: stubs },
    },
    digest,
    (f) => { faults.push(f); },
  );
  return {
    ...full,
    layout: {
      ...full.layout,
      placements: full.layout.placements.filter((p) => p.entryId === entry.id),
      spaces: full.layout.spaces.filter((s) => s.path[0] === entry.id),
    },
    anchors: full.anchors.filter((a) => a.path[0] === entry.id),
    collisions: full.collisions.filter((c) => c.entryId === entry.id),
    drawings: full.drawings.filter((d) => d.placement.includes(`/${entry.id}`)),
    patches: full.patches.filter((p) => p.support.entryId.includes(`/${entry.id}`)),
  };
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
