import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGjkSupportProbe } from "./IGjkSupportProbe";
import { projectGjkUpper } from "./projectGjkUpper";

const FILTER_MIN: number = 2 ** -450;
const FILTER_MAX: number = 2 ** 450;
const FILTER_EPS: number = 16 * Number.EPSILON;

/**
 * Probe the exact support vertex along a direction and its upper projection
 * over a packed flat `Float64Array` of `[x0, y0, z0, x1, y1, z1, ...]`
 * coordinates.
 *
 * Uses a two-pass scan: Pass 1 locates the first winning support vertex in
 * nearest-rounded binary64 arithmetic (preserving JoltPhysics 7f019b7
 * first-tie ordering) and evaluates its directed upper projection once;
 * Pass 2 certifies `maximum` using Rump (2012) section 4's error bound,
 * skipping vertices strictly behind the true support plane so Dekker
 * `projectGjkUpper` runs only for the winner and vertices within 16 ulps of
 * it.
 */
export function probeGjkExactCoords(
  coords: Float64Array,
  direction: IAutoMovieVector3,
): IGjkSupportProbe {
  const len: number = coords.length;
  const dx: number = direction.x;
  const dy: number = direction.y;
  const dz: number = direction.z;

  if (len === 3) {
    const vx: number = coords[0]!;
    const vy: number = coords[1]!;
    const vz: number = coords[2]!;
    const maximum: number = projectGjkUpper(
      vx,
      vy,
      vz,
      direction,
      vx * dx,
      vy * dy,
      vz * dz,
    );
    return {
      point: [
        [vx, vx],
        [vy, vy],
        [vz, vz],
      ],
      maximum,
    };
  }

  let bestIdx: number = 0;
  let estimate: number = -Infinity;
  let bestPx: number = coords[0]! * dx;
  let bestPy: number = coords[1]! * dy;
  let bestPz: number = coords[2]! * dz;
  for (let o: number = 0; o < len; o += 3) {
    const px: number = coords[o]! * dx;
    const py: number = coords[o + 1]! * dy;
    const pz: number = coords[o + 2]! * dz;
    const projection: number = px + py + pz;
    if (projection > estimate) {
      estimate = projection;
      bestIdx = o;
      bestPx = px;
      bestPy = py;
      bestPz = pz;
    }
  }

  const bvx: number = coords[bestIdx]!;
  const bvy: number = coords[bestIdx + 1]!;
  const bvz: number = coords[bestIdx + 2]!;
  let maximum: number = projectGjkUpper(
    bvx,
    bvy,
    bvz,
    direction,
    bestPx,
    bestPy,
    bestPz,
  );

  for (let o: number = 0; o < len; o += 3) {
    if (o === bestIdx) continue;
    const vx: number = coords[o]!;
    const vy: number = coords[o + 1]!;
    const vz: number = coords[o + 2]!;
    const px: number = vx * dx;
    const py: number = vy * dy;
    const pz: number = vz * dz;
    const projection: number = px + py + pz;
    if (projection < maximum) {
      const magnitude: number = Math.abs(px) + Math.abs(py) + Math.abs(pz);
      if (
        magnitude >= FILTER_MIN &&
        magnitude <= FILTER_MAX &&
        projection + magnitude * FILTER_EPS < maximum
      )
        continue;
    }
    const upper: number = projectGjkUpper(vx, vy, vz, direction, px, py, pz);
    maximum = Math.max(maximum, upper);
  }

  return {
    point: [
      [bvx, bvx],
      [bvy, bvy],
      [bvz, bvz],
    ],
    maximum,
  };
}
