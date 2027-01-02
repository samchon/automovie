import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { boundLoftSolid } from "./boundLoftSolid";
import { createNearestScratch } from "./createNearestScratch";
import { crossLoftSolid } from "./crossLoftSolid";
import { finishLoftSolidReading } from "./finishLoftSolidReading";
import { nearestLoftTriangle } from "./nearestLoftTriangle";

/**
 * Signed distance to a part's own solid, in its own coordinates. The vertex
 * normals of the closest triangle lift it to the curved loft.
 *
 * Null means that the point is outside by at least the limit (or strictly
 * deeper inside than the limit when `skipDeepInside` is set). Without a limit
 * every point has a reading.
 */
export function readLoftSolid(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "middleClear" | "leaves" | "reach" | "hint">,
  x: number,
  y: number,
  z: number,
  limit: number = Infinity,
  windingOut?: Float64Array,
  skipDeepInside: boolean = false,
  scratch?: { readonly nearest: ReturnType<typeof createNearestScratch>; readonly hit: Float64Array },
): ILoftSolidReading | null {
  if (part.root === null)
    return { distance: -Infinity, normal: [0, 0, 0], vertices: [0, 0, 0], shares: [1, 0, 0] };
  const hitScratch = scratch?.hit ?? new Float64Array(3);
  const nearest: number = nearestLoftTriangle(part, x, y, z, limit, hitScratch, part.solid, scratch?.nearest);
  // Resolve winding via O(log N) BVH ray crossing from an exterior anchor on
  // unseeded full-solid reads without winding-evidence collection (such as
  // `prepareDistance(sketch)`), avoiding O(N) solid-angle summation per query.
  let knownTurns: number | undefined;
  if (
    part.middle === undefined &&
    part.root === 0 &&
    windingOut === undefined &&
    nearest !== -2 &&
    !(nearest < 0 && skipDeepInside)
  ) {
    const solid: ILoftSolid = part.solid;
    if (solid.nodes.length > 0) {
      if (boundLoftSolid(solid, 0, x, y, z) > 0) {
        knownTurns = 0;
      } else {
        const bounds: Float64Array = solid.bounds;
        const lx: number = bounds[0]!;
        const ly: number = bounds[1]!;
        const lz: number = bounds[2]!;
        const hx: number = bounds[3]!;
        const hy: number = bounds[4]!;
        const hz: number = bounds[5]!;
        const sx: number = hx - lx;
        const sy: number = hy - ly;
        const sz: number = hz - lz;
        const far: number = Math.max(
          Math.abs(lx), Math.abs(hx),
          Math.abs(ly), Math.abs(hy),
          Math.abs(lz), Math.abs(hz),
        );
        const span: number = Math.max(sx, sy, sz, 16 * Number.EPSILON * far, Number.MIN_VALUE * 64);
        const ox: number = hx + span + 0.13 * (sx + span);
        const oy: number = ly + 0.37 * (sy + span);
        const oz: number = lz + 0.29 * (sz + span);
        if (Math.abs(ox) < Infinity && Math.abs(oy) < Infinity && Math.abs(oz) < Infinity) {
          const crossings: number = crossLoftSolid(solid, 0, ox, oy, oz, x, y, z);
          knownTurns = crossings === 0 ? 0 : -crossings;
        }
      }
    }
  }
  return finishLoftSolidReading(
    part,
    x,
    y,
    z,
    nearest,
    hitScratch[0]!,
    hitScratch[1]!,
    hitScratch[2]!,
    knownTurns,
    windingOut,
    skipDeepInside,
    scratch?.nearest,
  );
}
