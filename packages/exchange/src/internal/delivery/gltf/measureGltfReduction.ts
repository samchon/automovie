import type {
  IAutoMovieExportObservation,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IGltfReduction } from "./IGltfReduction";

/**
 * Compare LBS with the source and emitted coefficients at the same pose.
 * Subtract coefficients before multiplying by the joint transforms. This
 * isolates the weight profile from bind precision, DQ and post-skin effects.
 */
export function measureGltfReduction(
  study: IGltfReduction,
  world: readonly number[][],
  morph: readonly number[] | undefined,
  witness: readonly string[],
  scratch: Float64Array,
): void {
  const { geometry, source, joints, inverse, evidence, differences } = study;
  const width: number = source.weights.length / (geometry.positions.length / 3);
  const targets: readonly IAutoMovieMeshMorphTarget[] = geometry.source.targets ??
    [];
  let points: Float32Array | Float64Array = geometry.positions;
  if (morph) {
    for (let slot: number = 0; slot < targets.length; ++slot) {
      const weight: number = morph[slot]!;
      if (weight === 0) continue;
      if (points !== scratch) {
        scratch.set(geometry.positions);
        points = scratch;
      }
      const target: IAutoMovieMeshMorphTarget = targets[slot]!;
      for (let row: number = 0; row < target.positions.length; row += 3) {
        const index: number = target.indices
          ? 3 * target.indices[row / 3]!
          : row;
        for (let k: number = 0; k < 3; ++k)
          points[index +
            k] =
            points[index +
            k]! + weight * Math.fround(target.positions[row + k]!);
      }
    }
  }
  const prior: IAutoMovieExportObservation | undefined = evidence[2];
  let maximum: number = prior?.maximum ?? -1;
  let vertex: number = -1;
  for (let v: number = 0; v < geometry.positions.length / 3; ++v) {
    const x: number = points[v * 3]!;
    const y: number = points[v * 3 + 1]!;
    const z: number = points[v * 3 + 2]!;
    let dx: number = 0;
    let dy: number = 0;
    let dz: number = 0;
    for (let slot: number = 0; slot < width; ++slot) {
      const row: number = v * width + slot;
      const difference: number = differences[row]!;
      if (difference === 0) continue;
      const id: number = source.boneIndices[row]!;
      const b: number = 16 * id;
      const u: number = inverse[b]! * x +
        inverse[b +
        4]! * y +
        inverse[b +
        8]! * z +
        inverse[b +
        12]!;
      const v0: number = inverse[b +
        1]! * x +
        inverse[b +
        5]! * y +
        inverse[b +
        9]! * z +
        inverse[b +
        13]!;
      const w: number = inverse[b +
        2]! * x +
        inverse[b +
        6]! * y +
        inverse[b +
        10]! * z +
        inverse[b +
        14]!;
      const m: number[] = world[joints[id]!]!;
      dx += difference * (m[0]! * u + m[4]! * v0 + m[8]! * w + m[12]!);
      dy += difference * (m[1]! * u + m[5]! * v0 + m[9]! * w + m[13]!);
      dz += difference * (m[2]! * u + m[6]! * v0 + m[10]! * w + m[14]!);
    }
    // A zero displacement can only win the first observation. For every
    // nonzero vector keep the host's hypot rounding, including subnormals
    // and ties that decide which vertex witnesses the maximum.
    if (dx === 0 && dy === 0 && dz === 0 && maximum >= 0) continue;
    const residual: number = Math.hypot(dx, dy, dz);
    if (!(residual <= maximum)) {
      maximum = Number.isFinite(residual) ? residual : Infinity;
      vertex = v;
    }
  }
  if (vertex >= 0) evidence[2] = {
    metric: "position-m", type: "measured", maximum, bound: null,
    witness: [...witness, "vertex", String(vertex)],
  };
}
