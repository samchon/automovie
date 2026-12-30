import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieHeightRule,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { collisionIndex } from "../environment-runtime/collisionIndex";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import type { IRouteBorder } from "./IRouteBorder";
import type { IRouteFoot } from "./IRouteFoot";
import type { IRouteGround } from "./IRouteGround";

/**
 * Prepare the grounds of a scene for the contacts of a body.
 *
 * Both the grounds and their borders are indexed by their boxes on the plan. The
 * index keeps the order of the scene, which decides between equals.
 */
export function prepareRouteGround(
  scene: readonly IAutoMovieEnvironmentCollisionShape[],
): IRouteGround {
  const grounds = scene.flatMap(({ geometry }) => {
    if (geometry.kind !== "ground") return [];
    const { boundary, holes, rule, onward } = geometry;
    const length: number = onward === undefined ? 0 : hypotBinary64(onward.x, onward.z);
    const rings: readonly (readonly IAutoMovieEnvironmentPlanPoint[])[] = [boundary, ...holes];
    const rim: number = placeWeldDistance(boundary);
    return [{
      rings,
      rule,
      rim,
      // A point on the rim still lies on the ground.
      bounds: boundsOf(boundary, 2 * rim),
      onward: onward === undefined || length === 0 ? null : { x: onward.x / length, z: onward.z / length },
      sample: prepareGroundRule(rule).sample,
      inside: prepareBoundary(boundary),
      // The rim of a hole still bears.
      voids: holes.map((hole) => prepareSurfaceContainsPoint(hole, false)),
    }];
  });

  const groundCount: number = grounds.length;
  const flatGrounds: boolean = groundCount <= FLAT_GROUND_LIMIT;
  const scanCount: number = flatGrounds ? groundCount : 0;
  const groundMinX: Float64Array = new Float64Array(scanCount);
  const groundMaxX: Float64Array = new Float64Array(scanCount);
  const groundMinZ: Float64Array = new Float64Array(scanCount);
  const groundMaxZ: Float64Array = new Float64Array(scanCount);
  for (let i: number = 0; i < scanCount; ++i) {
    const b = grounds[i]!.bounds;
    groundMinX[i] = b.min.x;
    groundMaxX[i] = b.max.x;
    groundMinZ[i] = b.min.z;
    groundMaxZ[i] = b.max.z;
  }
  const under = flatGrounds
    ? null
    : collisionIndex(grounds.map(({ bounds }, index) => ({ bounds, index })));
  const rims: readonly IRim[] = grounds.flatMap(({ rings, rim }, ground) =>
    rings.flatMap((ring) =>
      ring.map((a, i) => lineOf(a, ring[(i + 1) % ring.length]!, rim, ground)),
    ),
  );
  const rimCount: number = rims.length;
  const flatRims: boolean = rimCount <= FLAT_RIM_LIMIT;
  const scanRims: number = flatRims ? rimCount : 0;
  const rimMinX: Float64Array = new Float64Array(scanRims);
  const rimMaxX: Float64Array = new Float64Array(scanRims);
  const rimMinZ: Float64Array = new Float64Array(scanRims);
  const rimMaxZ: Float64Array = new Float64Array(scanRims);
  for (let i: number = 0; i < scanRims; ++i) {
    const b = rims[i]!.bounds;
    rimMinX[i] = b.min.x;
    rimMaxX[i] = b.max.x;
    rimMinZ[i] = b.min.z;
    rimMaxZ[i] = b.max.z;
  }
  const rimsIn = flatRims ? null : collisionIndex(rims);
  const beds: readonly IRim[] = grounds.flatMap(({ rule, rim }, ground) =>
    bedBorders(rule, rim, ground),
  );
  const bedsIn = beds.length > 0 ? collisionIndex(beds) : null;
  const lattices = grounds.flatMap(({ rule, rim, bounds }) =>
    rule.kind === "heightfield" ? [{ rule, rim, bounds }] : [],
  );

  function queryRims(
    minX: number,
    minZ: number,
    maxX: number,
    maxZ: number,
  ): readonly IRim[] {
    if (!flatRims)
      return rimsIn!({
        min: { x: minX, y: 0, z: minZ },
        max: { x: maxX, y: 0, z: maxZ },
      });
    const out: IRim[] = [];
    for (let i: number = 0; i < rimCount; ++i) {
      if (
        rimMinX[i]! > maxX ||
        rimMaxX[i]! < minX ||
        rimMinZ[i]! > maxZ ||
        rimMaxZ[i]! < minZ
      )
        continue;
      out.push(rims[i]!);
    }
    return out;
  }

  function read(ground: number, x: number, z: number): IRouteFoot {
    const { height, normal } = grounds[ground]!.sample(x, z);
    // A rise too steep for binary64 has no normal.
    return normal === null
      ? { x, z, height, slopeX: Infinity, slopeZ: Infinity, ground }
      : {
          x,
          z,
          height,
          slopeX: -normal.x / normal.y,
          slopeZ: -normal.z / normal.y,
          ground,
        };
  }

  return {
    even: (ground) => grounds[ground]!.rule.kind === "constant" && grounds[ground]!.onward === null,
    borders(min, max) {
      const hitRims: readonly IRim[] = queryRims(min.x, min.z, max.x, max.z);
      if (bedsIn === null && lattices.length === 0) return hitRims;
      const box: IAutoMovieWorldBounds = { min: { ...min, y: 0 }, max: { ...max, y: 0 } };
      return [
        ...hitRims,
        ...(bedsIn === null ? [] : bedsIn(box)),
        ...lattices.flatMap((lattice) => latticeBorders(lattice, box)),
      ];
    },
    onward: (ground) => grounds[ground]!.onward,
    foot(x, z, near, reach) {
      const point = { x, y: 0, z };
      let best: IRouteFoot | null = null;
      let least: number = Infinity;
      if (flatGrounds) {
        for (let index: number = 0; index < groundCount; ++index) {
          if (
            x < groundMinX[index]! ||
            x > groundMaxX[index]! ||
            z < groundMinZ[index]! ||
            z > groundMaxZ[index]!
          )
            continue;
          const { inside, voids } = grounds[index]!;
          if (!inside(point) || voids.some((hole) => hole(point))) continue;
          const foot: IRouteFoot = read(index, x, z);
          // All grounds within reach are equally near.
          const off: number = Math.max(reach, Math.abs(foot.height - near));
          if (
            best !== null && (off > least || off === least && foot.height <= best.height)
          )
            continue;
          best = foot;
          least = off;
        }
        return best;
      }
      for (const { index } of under!({ min: point, max: point })) {
        const { inside, voids } = grounds[index]!;
        if (!inside(point) || voids.some((hole) => hole(point))) continue;
        const foot: IRouteFoot = read(index, x, z);
        // All grounds within reach are equally near.
        const off: number = Math.max(reach, Math.abs(foot.height - near));
        if (
          best !== null && (off > least || off === least && foot.height <= best.height)
        )
          continue;
        best = foot;
        least = off;
      }
      return best;
    },
    gap(x, z, dx, dz, near, reach) {
      let ahead: number = Infinity, behind: number = Infinity, high: number = 0, low: number = 0;
      const far: number = grounds.reduce((most, { bounds: { min, max } }) =>
        Math.max(most, Math.abs(min.x - x), Math.abs(max.x - x), Math.abs(min.z - z), Math.abs(max.z - z)), 0);
      // A box twice as wide until it holds the rims of both sides, or every rim.
      for (let within: number = NEAR;; within *= 2) {
        for (
          const a of
          queryRims(x - within, z - within, x + within, z + within)
        ) {
          const cross: number = dx * a.dz - dz * a.dx;
          if (cross === 0) continue;
          const share: number = ((a.x - x) * dz - (a.z - z) * dx) / cross;
          if (share < 0 || share > 1) continue;
          const along: number = ((a.x - x) * a.dz - (a.z - z) * a.dx) / cross;
          if (along >= 0 ? along >= ahead : -along >= behind) continue;
          const { height } = read(a.ground, x + along * dx, z + along * dz);
          if (Math.abs(height - near) > reach) continue;
          if (along >= 0) {
            ahead = along;
            high = height;
          } else {
            behind = -along;
            low = height;
          }
        }
        if (ahead <= within && behind <= within || within >= far) break;
      }
      const width: number = ahead + behind;
      if (width === Infinity) return null;
      const slope: number = width > 0 ? (high - low) / width : 0;
      return {
        width, rise: Math.abs(high - low),
        foot: { x, z, height: low + slope * behind, slopeX: slope * dx, slopeZ: slope * dz, ground: -1 },
      };
    },
  };
}

/** Ground count below which a flat typed AABB scan avoids index allocations. */
const FLAT_GROUND_LIMIT: number = 16;

/** Rim count below which a flat typed AABB scan avoids index allocations. */
const FLAT_RIM_LIMIT: number = 24;

/** Metres to both sides in which a rim is looked for first. */
const NEAR: number = 1;

interface IRim extends IRouteBorder {
  readonly ground: number;
  readonly bounds: IAutoMovieWorldBounds;
}

function boundsOf(
  points: readonly IAutoMovieEnvironmentPlanPoint[],
  more: number,
): IAutoMovieWorldBounds {
  const min = { x: Infinity, y: 0, z: Infinity }, max = { x: -Infinity, y: 0, z: -Infinity };
  for (const { x, z } of points) {
    min.x = Math.min(min.x, x - more);
    min.z = Math.min(min.z, z - more);
    max.x = Math.max(max.x, x + more);
    max.z = Math.max(max.z, z + more);
  }
  return { min, max };
}

/** A rectangle's strict interior needs no winding or edge distance test. */
function prepareBoundary(
  points: readonly IAutoMovieEnvironmentPlanPoint[],
): (point: IAutoMovieEnvironmentPlanPoint) => boolean {
  const contains = prepareSurfaceContainsPoint(points);
  if (points.length !== 4) return contains;
  const a = points[0]!, b = points[1]!, c = points[2]!, d = points[3]!;
  if (
    (a.x === b.x && b.z === c.z && c.x === d.x && d.z === a.z) ||
    (a.z === b.z && b.x === c.x && c.z === d.z && d.x === a.x)
  ) {
    const minX: number = Math.min(a.x, c.x), maxX: number = Math.max(a.x, c.x);
    const minZ: number = Math.min(a.z, c.z), maxZ: number = Math.max(a.z, c.z);
    return (point) =>
      (point.x > minX && point.x < maxX && point.z > minZ && point.z < maxZ) ||
      contains(point);
  }
  return contains;
}

function lineOf(
  a: IAutoMovieEnvironmentPlanPoint, b: IAutoMovieEnvironmentPlanPoint, rim: number, ground: number,
): IRim {
  return {
    x: a.x,
    z: a.z,
    dx: b.x - a.x,
    dz: b.z - a.z,
    radius: 0,
    rim,
    ground,
    bounds: boundsOf([a, b], 0),
  };
}

/** The sides of every bed, and round each the line up to which its margin keeps the height. */
function bedBorders(
  rule: IAutoMovieHeightRule,
  rim: number,
  ground: number,
): readonly IRim[] {
  if (rule.kind !== "graded") return [];
  return rule.beds.flatMap(({ polygon, margin }) => {
    const area: number = polygon.reduce((sum, a, i) => {
      const b = polygon[(i + 1) % polygon.length]!;
      return sum + a.x * b.z - a.z * b.x;
    }, 0);
    return polygon.flatMap((a, i) => {
      const b = polygon[(i + 1) % polygon.length]!;
      const side: IRim = lineOf(a, b, rim, ground);
      if (margin === 0) return [side];
      const out: number = (area < 0 ? -margin : margin) / hypotBinary64(side.dx, side.dz);
      const x: number = side.dz * out, z: number = -side.dx * out;
      return [
        side,
        lineOf(
          { x: a.x + x, z: a.z + z },
          { x: b.x + x, z: b.z + z },
          rim,
          ground,
        ),
        {
          x: a.x,
          z: a.z,
          dx: 0,
          dz: 0,
          radius: margin,
          rim,
          ground,
          bounds: boundsOf([a], margin),
        },
      ];
    });
  });
}

/** The lines of a height field's lattice within a box. */
function latticeBorders(
  { rule, rim, bounds: { min, max } }: {
    readonly rule: IAutoMovieHeightRule.IHeightfield; readonly rim: number; readonly bounds: IAutoMovieWorldBounds;
  },
  box: IAutoMovieWorldBounds,
): readonly IRouteBorder[] {
  const from = { x: Math.max(min.x, box.min.x), z: Math.max(min.z, box.min.z) };
  const to = { x: Math.min(max.x, box.max.x), z: Math.min(max.z, box.max.z) };
  if (from.x > to.x || from.z > to.z) return [];
  const { originX, originZ, spacingX, spacingZ, columns, rows } = rule;
  return [
    ...knots(originX, spacingX, columns, from.x, to.x).map((x) => ({ x, z: min.z, dx: 0, dz: max.z - min.z, radius: 0, rim })),
    ...knots(originZ, spacingZ, rows, from.z, to.z).map((z) => ({ x: min.x, z, dx: max.x - min.x, dz: 0, radius: 0, rim })),
  ];
}

function knots(
  origin: number,
  spacing: number,
  count: number,
  from: number,
  to: number,
): readonly number[] {
  const first: number = Math.max(0, Math.ceil((from - origin) / spacing));
  const last: number = Math.min(count - 1, Math.floor((to - origin) / spacing));
  return Array.from(
    { length: Math.max(0, last - first + 1) },
    (_, i) => origin + (first + i) * spacing,
  );
}
