import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieExportObservation,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IDeliveryReduction } from "./IDeliveryReduction";
import { farthestPoint } from "./farthestPoint";

/**
 * Compare LBS with the source and emitted coefficients at the same pose.
 * Subtract coefficients before multiplying by the joint transforms. This
 * isolates the weight profile from bind precision, DQ and post-skin effects.
 *
 * No joint carries a vertex farther from the origin than `reach`, so a vertex moves
 * by less than the sum of its changes times `reach`. A vertex for which that lies below
 * the greatest distance found is passed over.
 */
export function measureDeliveryReduction(
  study: IDeliveryReduction,
  world: readonly ArrayLike<number>[],
  morph: ArrayLike<number> | undefined,
  witness: readonly string[],
  scratch: Float64Array,
): void {
  const { positions, source, joints, inverse, evidence, differences, vertices, changes, palette } = study;
  const vertexCount: number = positions.length / 3;
  if (vertexCount === 0) return;
  const prior: IAutoMovieExportObservation | undefined = evidence[0];
  let maximum: number = prior?.maximum ?? -1;
  let vertex: number = -1;
  // An unchanged vertex can only win the first observation.
  if (maximum < 0 && vertices[0] !== 0) {
    maximum = 0;
    vertex = 0;
  }
  if (vertices.length > 0) {
    const width: number = source.weights.length / vertexCount;
    const targets: readonly IAutoMovieMeshMorphTarget[] = study.targets ?? [];
    let points: Float32Array | Float64Array = positions;
    if (morph) {
      for (let slot: number = 0; slot < targets.length; ++slot) {
        const weight: number = morph[slot]!;
        if (weight === 0) continue;
        if (points !== scratch) {
          scratch.set(positions);
          points = scratch;
        }
        const target: IAutoMovieMeshMorphTarget = targets[slot]!;
        const moved: ArrayLike<number> = target.positions;
        for (let row: number = 0; row < moved.length; row += 3) {
          const at: number = target.indices
            ? 3 * target.indices[row / 3]!
            : row;
          points[at] = points[at]! + weight * Math.fround(moved[row]!);
          points[at +
            1] =
            points[at +
            1]! + weight * Math.fround(moved[row + 1]!);
          points[at +
            2] =
            points[at +
            2]! + weight * Math.fround(moved[row + 2]!);
        }
      }
    }
    const radius: number = points === positions
      ? study.radius
      : farthestPoint(points.subarray(0, positions.length));
    let reach: number = 0;
    for (let joint: number = 0; joint < joints.length; ++joint) {
      const m: ArrayLike<number> = world[joints[joint]!]!;
      const b: number = 16 * joint;
      const p: number = 12 * joint;
      let turn: number = 0;
      let shift: number = 0;
      for (let row: number = 0; row < 3; ++row) {
        for (let column: number = 0; column < 4; ++column) {
          const value: number = m[row]! * inverse[b + 4 * column]! +
            m[4 + row]! * inverse[b + 4 * column + 1]! +
            m[8 + row]! * inverse[b + 4 * column + 2]! +
            (column === 3 ? m[12 + row]! : 0);
          palette[p + 4 * row + column] = value;
          if (column === 3) shift += value * value;
          else turn += value * value;
        }
      }
      reach = Math.max(reach, Math.sqrt(turn) * radius + Math.sqrt(shift));
    }
    // The room of a billionth covers the rounding of both sides.
    reach *= 1 + 1e-9;
    const boneIndices: ArrayLike<number> = source.boneIndices;
    for (let at: number = 0; at < vertices.length; ++at) {
      if (changes[at]! * reach < maximum) continue;
      const v: number = vertices[at]!;
      const x: number = points[3 * v]!;
      const y: number = points[3 * v + 1]!;
      const z: number = points[3 * v + 2]!;
      let dx: number = 0;
      let dy: number = 0;
      let dz: number = 0;
      for (let row: number = v * width; row < (v + 1) * width; ++row) {
        const difference: number = differences[row]!;
        if (difference === 0) continue;
        const p: number = 12 * boneIndices[row]!;
        dx +=
          difference * (palette[p]! * x +
          palette[p +
          1]! * y +
          palette[p +
          2]! * z +
          palette[p +
          3]!);
        dy +=
          difference * (palette[p +
          4]! * x +
          palette[p +
          5]! * y +
          palette[p +
          6]! * z +
          palette[p +
          7]!);
        dz +=
          difference * (palette[p +
          8]! * x +
          palette[p +
          9]! * y +
          palette[p +
          10]! * z +
          palette[p +
          11]!);
      }
      // A zero displacement can only win the first observation. For every
      // nonzero vector use deterministic hypot so subnormals and ties agree
      // across hosts when deciding which vertex witnesses the maximum.
      if (dx === 0 && dy === 0 && dz === 0 && maximum >= 0) continue;
      const residual: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
      if (residual > maximum) {
        maximum = residual;
        vertex = v;
      }
    }
  }
  if (vertex >= 0) evidence[0] = {
    metric: "position-m", type: "measured", maximum, bound: null,
    witness: [...witness, "vertex", String(vertex)],
  };
}
