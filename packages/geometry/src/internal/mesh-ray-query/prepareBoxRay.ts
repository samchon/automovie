import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IPreparedBoxRay } from "./IPreparedBoxRay";
import { slabTravel } from "./slabTravel";

const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

/**
 * Prepare direction and reciprocal once for all boxes on this segment.
 *
 * @reference [pbrt-v3](https://github.com/mmp/pbrt-v3): the slab test with a prepared
 * reciprocal
 * @see https://github.com/mmp/pbrt-v3/blob/13d871faae88/src/core/geometry.h#L1401-L1427
 */
export function prepareBoxRay(
  origin: readonly number[],
  direction: readonly number[],
  maximum: number,
  minimum?: number,
): IPreparedBoxRay {
  const minimumTravel: number = minimum === undefined ? 0 : minimum;
  const vx: number = direction[0]!;
  const vy: number = direction[1]!;
  const vz: number = direction[2]!;
  if (
    origin.length !== 3 ||
    direction.length !== 3 ||
    (vx === 0 && vy === 0 && vz === 0) ||
    minimumTravel < 0 ||
    minimumTravel > maximum
  )
    throw new Error(
      "A ray needs a three-coordinate origin, a nonzero direction and 0 <= minimum <= maximum.",
    );
  const length: number = hypotBinary64(vx, vy, vz);
  const ox: number = origin[0]!;
  const oy: number = origin[1]!;
  const oz: number = origin[2]!;
  let dx: number = vx / length;
  let dy: number = vy / length;
  let dz: number = vz / length;
  const exceptional: boolean = overflowsBinary64(length) ||
    length < MINIMUM_NORMAL_BINARY64;
  if (exceptional) {
    // Binary64's smallest normal marks a representation regime, not an
    // admitted direction range: scale so one component has magnitude one.
    const scale: number = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
    const x: number = vx / scale;
    const y: number = vy / scale;
    const z: number = vz / scale;
    const scaledLength: number = hypotBinary64(x, y, z);
    dx = x / scaledLength;
    dy = y / scaledLength;
    dz = z / scaledLength;
  }
  const ix: number = 1 / dx;
  const iy: number = 1 / dy;
  const iz: number = 1 / dz;
  // PBRT expands far by 2 gamma(3) for subtraction, reciprocal and
  // multiplication. Round outwards on both sides for closed endpoints,
  // including a best distance supplied by an earlier triangle.
  const guard: number = 4 * Number.EPSILON;
  function entry(
    low: ArrayLike<number>,
    high: ArrayLike<number>,
    lo: number = 0,
    hi: number = 0,
  ): number | null {
    let near: number = minimumTravel;
    let far: number = maximum;
    if (dx === 0) {
      if (ox < low[lo]! || ox > high[hi]!) return null;
    } else {
      const a: number = slabTravel(low[lo]!, ox, ix, dx);
      const b: number = slabTravel(high[hi]!, ox, ix, dx);
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    if (dy === 0) {
      if (oy < low[lo + 1]! || oy > high[hi + 1]!) return null;
    } else {
      const a: number = slabTravel(low[lo + 1]!, oy, iy, dy);
      const b: number = slabTravel(high[hi + 1]!, oy, iy, dy);
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    if (dz === 0) {
      if (oz < low[lo + 2]! || oz > high[hi + 2]!) return null;
    } else {
      const a: number = slabTravel(low[lo + 2]!, oz, iz, dz);
      const b: number = slabTravel(high[hi + 2]!, oz, iz, dz);
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
    }
    const start: number = Math.max(minimumTravel, near * (1 - guard));
    return start <= far * (1 + guard) ? start : null;
  }
  return {
    ox,
    oy,
    oz,
    vx,
    vy,
    vz,
    length: exceptional ? null : length,
    dx,
    dy,
    dz,
    entry,
  };
}
