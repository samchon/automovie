import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IReductionStudy } from "./IReductionStudy";
import type { IWeightChanges } from "./IWeightChanges";
import { farthestPoint } from "./farthestPoint";

const LOW: number = AutoMovieGeometryMath.pow(2, -511);
const HIGH: number = AutoMovieGeometryMath.pow(2, 510);

/**
 * Compare linear blend skinning with the source and the written weights at one pose,
 * and keep the worst displacement in the study.
 *
 * The weights are subtracted before they are multiplied by the joint transforms. This
 * isolates the reduction from bind precision, dual quaternions and later effects.
 *
 * No joint carries a vertex farther from the origin than `reach`, so a vertex moves
 * by less than the sum of its changes times `reach`. A vertex for which that lies below
 * the greatest distance found is passed over.
 *
 * @param world World matrix of each node that is a joint.
 * @param scratch Room for the positions of the largest mesh with morph targets.
 */
export function measureReduction(
  study: IReductionStudy,
  world: readonly ArrayLike<number>[],
  morph: ArrayLike<number> | undefined,
  witness: readonly string[],
  scratch: Float64Array,
): void {
  const { positions, joints, inverse, palette }: IReductionStudy = study;
  const { vertices, offsets, deltas, totals, joints: slots }: IWeightChanges = study.changes;
  let maximum: number = study.worst?.maximum ?? -1;
  let vertex: number = -1;
  // An unchanged vertex can only win the first observation.
  if (maximum < 0 && vertices[0] !== 0) {
    maximum = 0;
    vertex = 0;
  }
  if (vertices.length > 0) {
    let points: Float32Array | Float64Array = positions;
    if (morph !== undefined && study.targets !== undefined) {
      for (let slot: number = 0; slot < study.targets.length; ++slot) {
        const weight: number = morph[slot]!;
        if (weight === 0) continue;
        if (points !== scratch) {
          scratch.set(positions);
          points = scratch;
        }
        const target = study.targets[slot]!;
        const moved: ArrayLike<number> = target.positions;
        for (let row: number = 0; row < moved.length; row += 3) {
          const at: number = target.indices ? 3 * target.indices[row / 3]! : row;
          for (let axis: number = 0; axis < 3; ++axis)
            points[at + axis] =
              points[at + axis]! + weight * Math.fround(moved[row + axis]!);
        }
      }
    }
    const radius: number = points === positions
      ? study.radius
      : farthestPoint(points.subarray(0, positions.length));
    let reach: number = 0;
    for (let slot: number = 0; slot < joints.length; ++slot) {
      const m: ArrayLike<number> = world[joints[slot]!]!;
      const b: number = 16 * slot;
      const p: number = 12 * slot;
      let turn: number = 0;
      let shift: number = 0;
      for (let row: number = 0; row < 3; ++row)
        for (let column: number = 0; column < 4; ++column) {
          const value: number = m[row]! * inverse[b + 4 * column]! +
            m[4 + row]! * inverse[b + 4 * column + 1]! +
            m[8 + row]! * inverse[b + 4 * column + 2]! +
            (column === 3 ? m[12 + row]! : 0);
          palette[p + 4 * row + column] = value;
          if (column === 3) shift += value * value;
          else turn += value * value;
        }
      reach = Math.max(reach, Math.sqrt(turn) * radius + Math.sqrt(shift));
    }
    // The room of a billionth covers the rounding of both sides.
    reach *= 1 + 1e-9;
    for (let at: number = 0; at < vertices.length; ++at) {
      if (totals[at]! * reach < maximum) continue;
      const v: number = vertices[at]!;
      const x: number = points[3 * v]!;
      const y: number = points[3 * v + 1]!;
      const z: number = points[3 * v + 2]!;
      let dx: number = 0;
      let dy: number = 0;
      let dz: number = 0;
      for (let entry: number = offsets[at]!; entry < offsets[at + 1]!; ++entry) {
        const delta: number = deltas[entry]!;
        const p: number = 12 * slots[entry]!;
        dx += delta *
          (palette[p]! * x + palette[p + 1]! * y + palette[p + 2]! * z + palette[p + 3]!);
        dy += delta *
          (palette[p + 4]! * x + palette[p + 5]! * y + palette[p + 6]! * z + palette[p + 7]!);
        dz += delta *
          (palette[p + 8]! * x + palette[p + 9]! * y + palette[p + 10]! * z + palette[p + 11]!);
      }
      // A zero displacement can only win the first observation. For every
      // nonzero vector use deterministic hypot so subnormals and ties agree
      // across hosts when deciding which vertex witnesses the maximum.
      if (dx === 0 && dy === 0 && dz === 0 && maximum >= 0) continue;
      if (maximum > 0) {
        if (maximum === Infinity) continue;
        const largest: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
        if (largest < maximum * 0.5) continue;
        if (maximum >= LOW && maximum <= HIGH && largest <= HIGH) {
          const bound: number = maximum * maximum;
          if (dx * dx + dy * dy + dz * dz < bound * (1 - 8 * Number.EPSILON))
            continue;
        }
      }
      const residual: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
      if (residual > maximum) {
        maximum = residual;
        vertex = v;
      }
    }
  }
  if (vertex >= 0)
    study.worst = {
      type: "measured",
      metric: "position-m",
      maximum,
      bound: null,
      witness: [...witness, "vertex", String(vertex)],
    };
}
