import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { compactField } from "./compactField";
import { evaluateHermiteField } from "./evaluateHermiteField";

/**
 * Sample one rigid compact field once in its rest box, including its three
 * derivative channels (Vaillant et al. 2013, sections 4.1 and 6). Each axis
 * has 32 samples. The bounding planes pass through the outer sample nodes.
 *
 * Trilinear sampling follows PBRT v4's SampledGrid::Lookup. The eight nodes
 * share weights across channels. A point outside the field's box has zero
 * value and gradient, also when reached during a projection step.
 * https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/containers.h#L784-L800
 */
export function prepareImplicitGrid(
  field: IAutoMovieImplicitRegion,
): (x: number, y: number, z: number, gradient?: Float64Array) => number {
  const size: number = 32;
  const last: number = size - 1;
  const box: readonly number[] | Float64Array = field.bounds;
  const x0: number = box[0]!;
  const y0: number = box[1]!;
  const z0: number = box[2]!;
  const x1: number = box[3]!;
  const y1: number = box[4]!;
  const z1: number = box[5]!;
  const sx: number = last / (x1 - x0);
  const sy: number = last / (y1 - y0);
  const sz: number = last / (z1 - z0);
  const grid: Float32Array = new Float32Array(4 * powBinary64(size, 3));
  const slope: Float64Array = new Float64Array(1);
  const normal: Float64Array = new Float64Array(3);
  let at: number = 0;
  for (let k: number = 0; k < size; ++k) {
    const zCoord: number = z0 + k / sz;
    for (let j: number = 0; j < size; ++j) {
      const yCoord: number = y0 + j / sy;
      for (let i: number = 0; i < size; ++i) {
        const distance: number = evaluateHermiteField(
          field,
          x0 + i / sx,
          yCoord,
          zCoord,
          normal,
        );
        const sVal: number = compactField(distance, field.radius, slope);
        const gSlope: number = slope[0]!;
        grid[at] = sVal;
        grid[at + 1] = normal[0]! * gSlope;
        grid[at + 2] = normal[1]! * gSlope;
        grid[at + 3] = normal[2]! * gSlope;
        at += 4;
      }
    }
  }

  const rowStride: number = 4 * size;
  const planeStride: number = 4 * size * size;
  return (x: number, y: number, z: number, gradient?: Float64Array): number => {
    // Project onto the carrier axes before testing the box, as in
    // three.js OBB.containsPoint. The caller already needs those local
    // coordinates to look up the field.
    // https://github.com/mrdoob/three.js/blob/ff444bfabf7656fd279d354d2d3905ac52fc2449/examples/jsm/math/OBB.js#L178-L189
    if (x < x0 || y < y0 || z < z0 || x > x1 || y > y1 || z > z1) {
      if (gradient !== undefined) {
        gradient[0] = 0;
        gradient[1] = 0;
        gradient[2] = 0;
      }
      return 0;
    }
    const u: number = (x - x0) * sx;
    const v: number = (y - y0) * sy;
    const w: number = (z - z0) * sz;
    const i: number = Math.min(Math.floor(u), last - 1);
    const j: number = Math.min(Math.floor(v), last - 1);
    const k: number = Math.min(Math.floor(w), last - 1);
    const dx: number = u - i;
    const dy: number = v - j;
    const dz: number = w - k;
    const ox: number = 1 - dx;
    const oy: number = 1 - dy;
    const oz: number = 1 - dz;
    const o0: number = 4 * (i + size * (j + size * k));
    const o1: number = o0 + 4;
    const o2: number = o0 + rowStride;
    const o3: number = o2 + 4;
    const o4: number = o0 + planeStride;
    const o5: number = o4 + 4;
    const o6: number = o4 + rowStride;
    const o7: number = o6 + 4;
    const w0: number = ox * oy * oz;
    const w1: number = dx * oy * oz;
    const w2: number = ox * dy * oz;
    const w3: number = dx * dy * oz;
    const w4: number = ox * oy * dz;
    const w5: number = dx * oy * dz;
    const w6: number = ox * dy * dz;
    const w7: number = dx * dy * dz;
    let value: number = 0;
    value += w0 * grid[o0]!;
    value += w1 * grid[o1]!;
    value += w2 * grid[o2]!;
    value += w3 * grid[o3]!;
    value += w4 * grid[o4]!;
    value += w5 * grid[o5]!;
    value += w6 * grid[o6]!;
    value += w7 * grid[o7]!;
    if (gradient !== undefined) {
      let g0: number = 0;
      let g1: number = 0;
      let g2: number = 0;
      g0 += w0 * grid[o0 + 1]!;
      g1 += w0 * grid[o0 + 2]!;
      g2 += w0 * grid[o0 + 3]!;
      g0 += w1 * grid[o1 + 1]!;
      g1 += w1 * grid[o1 + 2]!;
      g2 += w1 * grid[o1 + 3]!;
      g0 += w2 * grid[o2 + 1]!;
      g1 += w2 * grid[o2 + 2]!;
      g2 += w2 * grid[o2 + 3]!;
      g0 += w3 * grid[o3 + 1]!;
      g1 += w3 * grid[o3 + 2]!;
      g2 += w3 * grid[o3 + 3]!;
      g0 += w4 * grid[o4 + 1]!;
      g1 += w4 * grid[o4 + 2]!;
      g2 += w4 * grid[o4 + 3]!;
      g0 += w5 * grid[o5 + 1]!;
      g1 += w5 * grid[o5 + 2]!;
      g2 += w5 * grid[o5 + 3]!;
      g0 += w6 * grid[o6 + 1]!;
      g1 += w6 * grid[o6 + 2]!;
      g2 += w6 * grid[o6 + 3]!;
      g0 += w7 * grid[o7 + 1]!;
      g1 += w7 * grid[o7 + 2]!;
      g2 += w7 * grid[o7 + 3]!;
      gradient[0] = g0;
      gradient[1] = g1;
      gradient[2] = g2;
    }
    return value;
  };
}
