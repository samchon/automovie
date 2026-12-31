import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { SEPARATION_SHARE } from "../shape-separation/SEPARATION_SHARE";
import { prepareSeparationHull } from "../shape-separation/prepareSeparationHull";
import { separateCores } from "../shape-separation/separateCores";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { ISurfaceDriftView } from "./ISurfaceDriftView";
import type { ISurfaceFeature } from "./ISurfaceFeature";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { SURFACE_DRIFT_MISS } from "./SURFACE_DRIFT_MISS";
import { fillSurfaceGapTriangle } from "./fillSurfaceGapTriangle";
import { readSurfaceFeature } from "./readSurfaceFeature";

/** A frame that changes nothing, as the workspace packs one. */
const STILL: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);

/**
 * List what the parts of one surface have in the plane of touch around the place of a gap.
 *
 * @param reach Metres around the place within which parts are asked for.
 * @param level Height within which corners count as one feature at least, metres.
 * @param other Metres of the gap and of the other surface, where one part is all of it. They count with the
 *   size of a part in {@link SURFACE_DRIFT_MISS}. `null` where nobody asks which parts hold the place.
 * @returns The features, or `null` where a part that holds the place stands out of the plane. Then the
 *   place is no supporting one of the surface around it.
 */
export function listSurfaceFeatures(
  body: ISurfaceGapBody,
  side: 0 | 1,
  view: ISurfaceDriftView,
  reach: number,
  level: number,
  other: number | null,
  work: ISurfaceGapWorkspace,
): readonly ISurfaceFeature[] | null {
  const { nodes, skips, cores, corners, floor } = body;
  const { origin, normal, rounding } = view;
  const sign: number = side === 0 ? 1 : -1;
  const [nx, ny, nz]: readonly [number, number, number] = [sign * normal[0]!, sign * normal[1]!, sign * normal[2]!];
  const features: ISurfaceFeature[] = [];
  const deep: number = work.floors[side];
  const triangle = work.triangles[side]!;
  // No corner of a part lies further from its middle than twice the ball around all parts.
  const lowest: number = Math.max(level, 2 * SEPARATION_SHARE * body.reach) + rounding;
  for (let node: number = 0; node < skips.length;) {
    const at: number = 8 * node;
    if (misses(at)) {
      node = skips[node]!;
      continue;
    }
    const first: number = nodes[at + 6]!;
    for (let part: number = first; part < first + nodes[at + 7]!; ++part) {
      let core: ISeparationCore;
      if (cores === null) {
        fillSurfaceGapTriangle(triangle, corners, 9 * part, floor, deep);
        core = triangle;
      } else core = cores[part]!;
      if (!add(core)) return null;
    }
    ++node;
  }
  return features;

  /** Whether the box of a node lies below the plane or out of reach. */
  function misses(at: number): boolean {
    let high: number = 0, far: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const least: number = k === 1 && nodes[at + 1] === floor ? deep : nodes[at + k]!;
      const low: number = least - origin[k]!, top: number = nodes[at + 3 + k]! - origin[k]!;
      const way: number = k === 0 ? nx : k === 1 ? ny : nz;
      high += way * (way > 0 ? top : low);
      const away: number = Math.max(0, low, -top);
      far += away * away;
    }
    return high < -lowest || far > (reach + rounding) * (reach + rounding);
  }

  /** Add the feature of a part. Returns `false` where the part holds the place and stands out of the plane. */
  function add(core: ISeparationCore): boolean {
    const { count, disc, radius, vertices } = core;
    // The stored sum with the translation of a solid may have lost its small corners.
    const own: Float64Array | undefined = core.origin && core.corners;
    const local: Float64Array = new Float64Array(3 * count);
    let high: number = -Infinity;
    for (let o: number = 0; o < 3 * count; o += 3) {
      for (let k: number = 0; k < 3; ++k)
        local[o + k] = own ? core.origin![k]! - origin[k]! + own[o + k]! : vertices[o + k]! - origin[k]!;
      high = Math.max(high, nx * local[o]! + ny * local[o + 1]! + nz * local[o + 2]!);
    }
    if (disc !== null) {
      const { axis } = disc;
      const along: number = axis[0]! * nx + axis[1]! * ny + axis[2]! * nz;
      const px: number = nx - along * axis[0]!, py: number = ny - along * axis[1]!, pz: number = nz - along * axis[2]!;
      high += disc.radius * Math.sqrt(px * px + py * py + pz * pz);
    }
    high += radius;
    const slack: number = Math.max(core.tolerance, level) + rounding;
    if (high < -slack) return true;
    if (high <= slack) {
      features.push(readSurfaceFeature(core, local, view, side, slack, work.separation.polygons[side]));
      return true;
    }
    return other === null || !holds(core, local, SURFACE_DRIFT_MISS * (core.reach + other) + slack);
  }

  /** Whether the place lies in a part or within some metres of it. */
  function holds(core: ISeparationCore, local: Float64Array, within: number): boolean {
    if (cores === null)
      return closestPointOnTriangle(
        0, 0, 0,
        local[0]!, local[1]!, local[2]!,
        local[3]!, local[4]!, local[5]!,
        local[6]!, local[7]!, local[8]!,
        work.sum,
      ) <= within * within;
    const point: ISeparationCore = prepareSeparationHull([{ x: origin[0]!, y: origin[1]!, z: origin[2]! }], 0);
    return separateCores(core, STILL, 0, point, STILL, 0, within, work.separation, null);
  }
}
