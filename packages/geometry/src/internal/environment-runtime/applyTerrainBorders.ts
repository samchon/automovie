import type { IAutoMovieEnvironmentAnchor, IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import type { IEnvironmentState } from "./IEnvironmentState";
import { prepareGroundShapes } from "./prepareGroundShapes";
import { terrainBorderStations } from "./terrainBorderStations";
import type { reconcileTerrainBorders } from "./reconcileTerrainBorders";

/** Replace each affected parcel's shared law before publishing the assembled layout. */
export function applyTerrainBorders(
  state: IEnvironmentState,
  parcels: readonly reconcileTerrainBorders.IParcel[],
  result: reconcileTerrainBorders.IResult,
  qualify: (path: IAutoMovieEnvironmentAnchor["path"]) => string,
  digest: (value: unknown) => string,
): void {
  const changed = new Map<string, ReturnType<typeof prepare>>();
  function prepare(rule: IEnvironmentState.ITerrain["rule"]) {
    const ground = prepareGroundRule(rule);
    const lift = (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, y: ground.height(p.x, p.z) });
    const profiles = {
      ...rule, beds: [], relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 } as const,
    };
    function crossing(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3[] {
      return terrainBorderStations(a, b, profiles, { kind: "constant", value: 0 }, 1)
        .slice(1, -1).map((t) => lift({ x: a.x + t * (b.x - a.x), y: 0, z: a.z + t * (b.z - a.z) }));
    }
    return { rule, lift, crossing };
  }
  for (const parcel of parcels) {
    const rule = result.reconciledRules.get(parcel.id);
    if (rule?.kind === "graded" && rule !== parcel.rule)
      changed.set(qualify([parcel.id]), prepare(rule));
  }
  if (!changed.size) return;
  for (const [i, terrain] of state.terrain.entries()) {
    const change = changed.get(terrain.placement);
    if (change) state.terrain[i] = { ...terrain, rule: change.rule };
  }
  const shapeOf = prepareGroundShapes(digest);
  const shapes = new Map<string, number>();
  for (const [i, shape] of state.collisions.entries())
    if (shape.geometry.kind === "ground" && changed.has(shape.entryId))
      shapes.set(shape.geometry.surfaceId, i);
  for (const [i, patch] of state.patches.entries()) {
    const { support } = patch;
    const change = changed.get(support.entryId);
    if (!change) continue;
    const next = {
      ...patch, rule: change.rule,
      support: {
        ...support, boundary: support.boundary.map(change.lift),
        holes: support.holes.map((ring) => ring.map(change.lift)),
      },
    };
    state.patches[i] = next;
    const index = shapes.get(support.surfaceId);
    if (index !== undefined) state.collisions[index] = shapeOf(next)[0]!;
  }
  for (const [i, link] of state.links.entries()) {
    if (!link.sections.some((s) => changed.has(s.spaceId))) continue;
    const sections = link.sections.map((s) => {
      const change = changed.get(s.spaceId);
      if (!change || s.surfaceId === null || !s.surfaceId.startsWith(s.spaceId + "/")) return s;
      const [a, b, ...rest] = s.points;
      const points: [IAutoMovieVector3, IAutoMovieVector3, ...IAutoMovieVector3[]] =
        [change.lift(a), change.lift(b)];
      points.splice(1, 0, ...change.crossing(a, b));
      let previous = b;
      for (const p of rest) {
        points.push(...change.crossing(previous, p), change.lift(p));
        previous = p;
      }
      return { ...s, points, kind: s.kind === "level" && points.some((p) => p.y !== points[0].y)
        ? "grade" as const : s.kind };
    });
    let length = 0;
    for (const { points } of sections) for (let j = 1; j < points.length; ++j) {
      const a = points[j - 1]!;
      const b = points[j]!;
      length += hypotBinary64(a.x - b.x, a.y - b.y, a.z - b.z);
    }
    state.links[i] = { ...link, sections, length };
  }
  for (const [i, portal] of state.portals.entries()) {
    const change = changed.get(portal.spaceId);
    if (!change || portal.kind !== "path") continue;
    state.portals[i] = { ...portal, frame: { ...portal.frame, position: change.lift(portal.frame.position) } };
  }
  for (const [i, anchor] of state.anchors.entries()) {
    if (anchor.path[1] !== "paths" && anchor.path[1] !== "amenities") continue;
    const change = changed.get(qualify([anchor.path[0]]));
    if (change) state.anchors[i] = {
      ...anchor, frame: { ...anchor.frame, position: change.lift(anchor.frame.position) },
    };
  }
}
