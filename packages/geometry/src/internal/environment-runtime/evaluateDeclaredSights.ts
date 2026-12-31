import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentSight,
  IAutoMovieSpaceLayer,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { judgeDemand } from "./judgeDemand";
import { matchesAnyState } from "./matchesAnyState";
import { prepareSightWalls } from "./prepareSightWalls";
import { prepareSightGround } from "./prepareSightGround";
import { environmentSight } from "./environmentSight";

/** Evaluate each sight in its declaring occurrence and keep findings beside the layout. */
export function evaluateDeclaredSights(
  input: IEnvironmentInput,
  state: IEnvironmentState,
  errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[],
): readonly IAutoMovieCompilerEnvironment.ISight[] {
  interface IQueuedSight {
    readonly path: IAutoMovieCompilerEnvironment.ISight["path"];
    readonly demand: IAutoMovieEnvironmentSight;
    readonly segments: readonly (string | number)[];
    readonly activeState: Readonly<Record<string, string>>;
  }
  const queued: IQueuedSight[] = [];
  const scopeTuple = (
    prefix: readonly string[],
    path: readonly [string, ...string[]],
  ): readonly [string, ...string[]] =>
    prefix.length === 0 ? path : [prefix[0]!, ...prefix.slice(1), ...path];
  const scopeDemand = (
    prefix: readonly string[],
    demand: IAutoMovieEnvironmentSight,
  ): IAutoMovieEnvironmentSight =>
    prefix.length === 0
      ? demand
      : {
          ...demand,
          from: scopeTuple(prefix, demand.from),
          to: scopeTuple(prefix, demand.to),
        };
  const collectQueued = (
    current: IEnvironmentInput,
    prefix: readonly string[],
    sourcePrefix: readonly (string | number)[],
    inheritedChoices: Readonly<Record<string, string>> | undefined,
  ): void => {
    const activeState: Readonly<Record<string, string>> =
      current.source.choices ?? inheritedChoices ?? {};
    const ownSights = current.source.sights;
    if (ownSights && ownSights.length > 0) {
      for (let i: number = 0; i < ownSights.length; ++i) {
        const sight = ownSights[i]!;
        if (sight.states?.length && !matchesAnyState(sight.states, activeState)) continue;
        queued.push({
          path: scopeTuple(prefix, [sight.id]),
          demand: scopeDemand(prefix, sight),
          segments: [...sourcePrefix, "sights", i],
          activeState,
        });
      }
    }
    const ownSpaceSights = current.spaceSights;
    if (ownSpaceSights && ownSpaceSights.length > 0) {
      for (const item of ownSpaceSights) {
        const choices = item.activeState ?? activeState;
        if (item.demand.states?.length && !matchesAnyState(item.demand.states, choices)) continue;
        queued.push({
          path: scopeTuple([...prefix, ...item.occurrence ?? []], [item.demand.id]),
          demand: scopeDemand(prefix, item.demand),
          segments: [...sourcePrefix, ...item.segments],
          activeState: choices,
        });
      }
    }
    for (const { path, input: child } of current.layouts ?? []) {
      collectQueued(
        child,
        [...prefix, ...path],
        [...sourcePrefix, "space", ...path, "layout"],
        current.source.choices ?? inheritedChoices,
      );
    }
  };
  collectQueued(input, [], [], undefined);
  if (queued.length === 0) return [];

  type Placement = IEnvironmentState["layout"]["placements"][number];
  const placementByPath = new Map<string, Placement>();
  const groups = new Map<string, Placement | null>();
  const placementById = new Map<string, Placement>();
  for (const p of state.layout.placements) {
    placementByPath.set(JSON.stringify(p.path), p);
    placementById.set(p.id, p);
    for (let n = 1; n < p.path.length; ++n) {
      const key = JSON.stringify(p.path.slice(0, n));
      groups.set(key, groups.has(key) ? null : p);
    }
  }
  const spaceByPath = new Map<string, IEnvironmentState["layout"]["spaces"][number]>();
  for (const s of state.layout.spaces) spaceByPath.set(JSON.stringify(s.path), s);
  // Compute per-space patch bounds lazily ONLY if a sight demand actually resolves a space endpoint,
  // mutating bounds in place to avoid per-vertex allocations.
  let spaceBoundsById: Map<string, IAutoMovieWorldBounds> | undefined;
  const getSpaceBounds = (spaceId: string): IAutoMovieWorldBounds | undefined => {
    if (!spaceBoundsById) {
      spaceBoundsById = new Map();
      for (const patch of state.patches) {
        const sid: string = patch.support.spaceId;
        const headroom: number = patch.headroom ?? 0;
        let cur = spaceBoundsById.get(sid);
        for (const pt of patch.support.boundary) {
          const topY: number = pt.y + headroom;
          if (!cur) {
            cur = {
              min: { x: pt.x, y: pt.y, z: pt.z },
              max: { x: pt.x, y: topY, z: pt.z },
            };
            spaceBoundsById.set(sid, cur);
          } else {
            if (pt.x < cur.min.x) cur.min.x = pt.x;
            if (pt.y < cur.min.y) cur.min.y = pt.y;
            if (pt.z < cur.min.z) cur.min.z = pt.z;
            if (pt.x > cur.max.x) cur.max.x = pt.x;
            if (topY > cur.max.y) cur.max.y = topY;
            if (pt.z > cur.max.z) cur.max.z = pt.z;
          }
        }
      }
    }
    return spaceBoundsById.get(spaceId);
  };
  const anchorByPath = new Map<string, IAutoMovieEnvironmentAnchor>();
  for (const a of state.anchors) anchorByPath.set(JSON.stringify(a.path), a);

  const transparentParts = new Map<string, Set<string>>();
  const unmatched = new Map<string, Set<string>>();
  for (const { placement, model } of state.drawings) {
    let clear: Set<string> | undefined;
    for (const m of model.materials) {
      if (m.opacity < 1) {
        clear ??= new Set();
        clear.add(m.id);
      }
    }
    const opaque = new Set<string>();
    for (const part of model.parts) {
      if (clear && part.material !== null && clear.has(part.material)) {
        let bucket = transparentParts.get(placement);
        if (!bucket) transparentParts.set(placement, (bucket = new Set()));
        bucket.add(part.id);
      } else {
        opaque.add(part.id);
      }
    }
    unmatched.set(placement, opaque);
  }

  // A passage controls walking. Only actual opaque parts can close an optical portal.
  const layersByOwner = new Map(state.layers.map((layer) => [layer.id, layer]));
  const layerOwnerForSpace = (spaceId: string | null | undefined): IAutoMovieSpaceLayer | undefined => {
    if (!spaceId) return undefined;
    for (let end = spaceId.lastIndexOf("/"); end > 0; end = spaceId.lastIndexOf("/", end - 1)) {
      const layer = layersByOwner.get(spaceId.slice(0, end));
      if (layer) return layer;
    }
    return undefined;
  };

  interface IEndpointResolution {
    readonly region: environmentSight.IRegion | null;
    readonly excludeIds: readonly string[];
  }
  const endpointCache = new Map<string, IEndpointResolution>();
  const resolveEndpoint = (
    path: readonly [string, ...string[]],
  ): IEndpointResolution => {
    const key: string = JSON.stringify(path);
    const cached = endpointCache.get(key);
    if (cached !== undefined) return cached;

    let result: IEndpointResolution;
    const exact = placementByPath.get(key);
    if (exact) {
      const bounds: IAutoMovieWorldBounds = exact.bounds ?? {
        min: exact.frame.position,
        max: exact.frame.position,
      };
      result = {
        region: { center: boundsMidpoint(bounds), bounds },
        excludeIds: [exact.id],
      };
    } else {
      const space = spaceByPath.get(key);
      if (space) {
        const spaceBounds = getSpaceBounds(space.id);
        const anchor = anchorByPath.get(key);
        const bounds: IAutoMovieWorldBounds | undefined =
          spaceBounds ??
          (anchor ? { min: anchor.frame.position, max: anchor.frame.position } : undefined);
        result = bounds
          ? {
              region: {
                spaceId: space.id,
                center: boundsMidpoint(bounds),
                bounds,
              },
              excludeIds: [],
            }
          : { region: null, excludeIds: [] };
      } else {
        const child = groups.get(key);
        if (child === null) {
          // No single eye or target face represents disconnected members.
          result = { region: null, excludeIds: [] };
        } else if (child) {
          result = resolveEndpoint(child.path);
        } else {
          const anchor = anchorByPath.get(key);
          if (anchor) {
            const pos = anchor.frame.position;
            result = {
              region: { center: pos, bounds: { min: pos, max: pos } },
              excludeIds: [],
            };
          } else {
            result = { region: null, excludeIds: [] };
          }
        }
      }
    }
    endpointCache.set(key, result);
    return result;
  };

  type Shape = IAutoMovieEnvironmentCollisionShape;
  const hasTransparent: boolean = transparentParts.size > 0;
  const opaque = state.collisions.filter((shape) => {
    if (shape.partId === null) return true;
    unmatched.get(shape.entryId)?.delete(shape.partId);
    return !hasTransparent || !(transparentParts.get(shape.entryId)?.has(shape.partId) ?? false);
  });
  const nearby = opaque.length ? collisionIndex(opaque) : null;
  const regions = state.regions?.length ? collisionIndex(state.regions) : null;
  const walls = new Map<string, ReturnType<typeof prepareSightWalls>>();
  const groundQueries = new Map<Shape, ReturnType<typeof prepareSightGround>>();
  const obstaclesByShape = new Map<Shape, environmentSight.IObstacle>();
  const prepared: NonNullable<Parameters<typeof environmentSight>[2]> = new Map();
  const unevaluatedFills = new Set<string>();
  const represented = new Set(opaque.map((s) => s.entryId));
  for (const layer of state.layers) {
    for (const opening of layer.openings) {
      if (!opening.fill) continue;
      const placement = layer.id + "/" + opening.fill;
      if (unmatched.get(placement)?.size || (!unmatched.has(placement) && !represented.has(placement)))
        unevaluatedFills.add(layer.id);
    }
  }

  const evaluated: IAutoMovieCompilerEnvironment.ISight[] = [];
  for (const { demand, segments, activeState, path } of queued) {
    const fromEnd = resolveEndpoint(demand.from);
    const toEnd = resolveEndpoint(demand.to);
    const fromLayer = layerOwnerForSpace(fromEnd.region?.spaceId);
    const toLayer = layerOwnerForSpace(toEnd.region?.spaceId);
    // Select one single owning building layer when endpoints do not span two distinct buildings.
    const selectedLayer: IAutoMovieSpaceLayer | undefined =
      fromLayer !== undefined && toLayer !== undefined
        ? fromLayer === toLayer
          ? fromLayer
          : undefined
        : fromLayer ?? toLayer;
    const resolveRegion = (
      path: readonly [string, ...string[]],
    ): environmentSight.IRegion | null => {
      const reg = resolveEndpoint(path).region;
      if (
        reg &&
        selectedLayer &&
        reg.spaceId &&
        reg.spaceId.startsWith(`${selectedLayer.id}/`)
      ) {
        return {
          ...reg,
          spaceId: reg.spaceId.slice(selectedLayer.id.length + 1),
        };
      }
      return reg;
    };

    const excluded = new Set<string>([...fromEnd.excludeIds, ...toEnd.excludeIds]);
    const obstacles: environmentSight.IObstacle[] = [];
    const possibleAreaBlockers: IAutoMovieWorldBounds[] = [];
    let uncertain = selectedLayer !== undefined && unevaluatedFills.has(selectedLayer.id);
    let surfaceBlocker: string | null = null;
    if (fromEnd.region && toEnd.region) {
      const from = fromEnd.region.center;
      const { min, max } = toEnd.region.bounds;
      const point = min.x === max.x && min.y === max.y && min.z === max.z;
      const query = expandSightBounds(toEnd.region.bounds, from);
      for (const region of regions?.(query) ?? []) {
        if (!point) {
          possibleAreaBlockers.push(region.bounds);
          continue;
        }
        let intersect = walls.get(region.spaceId);
        if (!intersect) walls.set(region.spaceId, intersect = prepareSightWalls(region));
        surfaceBlocker ??= intersect(from, min);
      }
      for (const shape of nearby?.(query) ?? []) {
        if (excluded.has(shape.entryId)) continue;
        const known = obstaclesByShape.get(shape);
        if (known) {
          obstacles.push(known);
          continue;
        }
        const geometry = shape.geometry;
        const id = placementById.get(shape.entryId)?.path.join("/") ?? shape.entryId;
        if (geometry.kind === "ground") {
          if (!point) {
            // A few sample rays cannot certify the whole target over relief.
            if (shape.bounds.max.y > Math.min(from.y, min.y)) possibleAreaBlockers.push(shape.bounds);
            continue;
          }
          let query = groundQueries.get(shape);
          if (!query) groundQueries.set(shape, query = prepareSightGround(geometry));
          const hit = query(from, min);
          if (hit === null) uncertain = true;
          if (hit) surfaceBlocker ??= id;
        } else if (geometry.kind === "box" || geometry.kind === "sphere") {
          const obstacle = { ...geometry, id, bounds: shape.bounds, frame: shape.frame };
          obstaclesByShape.set(shape, obstacle);
          obstacles.push(obstacle);
        } else if (point) uncertain = true;
        else possibleAreaBlockers.push(shape.bounds);
      }
    }
    const [answer] = environmentSight({
      demands: [demand],
      layer: selectedLayer,
      resolveRegion,
      obstacles,
      activeState,
    }, possibleAreaBlockers, prepared);
    if (!answer || answer.skipped) continue;

    const blocked = surfaceBlocker !== null;
    const bounds = blocked ? { min: 0, max: 0 } : uncertain ? { min: 0, max: answer.bounds.max } : answer.bounds;
    const verdict = judgeDemand(demand, bounds);
    const finalAnswer: environmentSight.IAnswer = {
      ...answer, verdict, bounds, proven: bounds.min === bounds.max,
      share: blocked ? 0 : answer.share, primaryBlocker: surfaceBlocker ?? answer.primaryBlocker,
    };
    evaluated.push({ ...finalAnswer, path });
    if (verdict === "met") continue;

    const blockerText: string = finalAnswer.primaryBlocker
      ? ` Primary blocker: "${finalAnswer.primaryBlocker}".`
      : "";
    errors.push(
      familyFinding(
        "environment.sight",
        "placement",
        segments,
        [finalAnswer.share, bounds.min, bounds.max],
        `Sight demand "${finalAnswer.id}" is ${verdict} (share ${finalAnswer.share.toFixed(4)}, bounds [${bounds.min.toFixed(4)}, ${bounds.max.toFixed(4)}], required ${demand.bound} ${demand.share}).${blockerText}`,
        "Adjust occluders, openings, or the sight demand so visibility satisfies the declared bound.",
      ),
    );
  }
  return evaluated;
}

function boundsMidpoint(b: IAutoMovieWorldBounds): IAutoMovieVector3 {
  return {
    x: (b.min.x + b.max.x) / 2,
    y: (b.min.y + b.max.y) / 2,
    z: (b.min.z + b.max.z) / 2,
  };
}

function expandSightBounds(
  b: IAutoMovieWorldBounds,
  p: IAutoMovieVector3,
): IAutoMovieWorldBounds {
  return {
    min: {
      x: Math.min(b.min.x, p.x),
      y: Math.min(b.min.y, p.y),
      z: Math.min(b.min.z, p.z),
    },
    max: {
      x: Math.max(b.max.x, p.x),
      y: Math.max(b.max.y, p.y),
      z: Math.max(b.max.z, p.z),
    },
  };
}
