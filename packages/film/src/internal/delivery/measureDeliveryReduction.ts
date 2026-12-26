import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieExportObservation,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IDeliveryReduction } from "./IDeliveryReduction";

/**
 * Compare LBS with the source and emitted coefficients at the same pose.
 * Subtract coefficients before multiplying by the joint transforms. This
 * isolates the weight profile from bind precision, DQ and post-skin effects.
 */
export function measureDeliveryReduction(
  study: IDeliveryReduction,
  world: readonly ArrayLike<number>[],
  morph: ArrayLike<number> | undefined,
  witness: readonly string[],
  scratch: Float64Array,
): void {
  const { positions, source, joints, inverse, evidence, differences, activeVertices } = study;
  const vertexCount: number = positions.length / 3;
  if (vertexCount === 0) return;
  const prior: IAutoMovieExportObservation | undefined = evidence[0];
  let maximum: number = prior?.maximum ?? -1;
  if (activeVertices !== undefined && activeVertices.length === 0) {
    if (maximum < 0)
      evidence[0] = {
        metric: "position-m",
        type: "measured",
        maximum: 0,
        bound: null,
        witness: [...witness, "vertex", "0"],
      };
    return;
  }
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
      const targetPositions: ArrayLike<number> = target.positions;
      const targetIndices: readonly number[] | Uint32Array | null | undefined = target.indices;
      const targetLength: number = targetPositions.length;
      if (targetIndices) {
        const itemCount: number = targetLength / 3;
        for (let item: number = 0; item < itemCount; ++item) {
          const row: number = 3 * item;
          const index: number = 3 * targetIndices[item]!;
          points[index] =
            points[index]! + weight * Math.fround(targetPositions[row]!);
          points[index +
            1] =
            points[index +
            1]! + weight * Math.fround(targetPositions[row + 1]!);
          points[index +
            2] =
            points[index +
            2]! + weight * Math.fround(targetPositions[row + 2]!);
        }
      } else {
        for (let row: number = 0; row < targetLength; row += 3) {
          points[row] =
            points[row]! + weight * Math.fround(targetPositions[row]!);
          points[row +
            1] =
            points[row +
            1]! + weight * Math.fround(targetPositions[row + 1]!);
          points[row +
            2] =
            points[row +
            2]! + weight * Math.fround(targetPositions[row + 2]!);
        }
      }
    }
  }
  const boneIndices: ArrayLike<number> = source.boneIndices;
  let vertex: number = -1;
  if (activeVertices !== undefined) {
    if (maximum < 0 && activeVertices[0] !== 0) {
      maximum = 0;
      vertex = 0;
    }
    const activeCount: number = activeVertices.length;
    for (let a: number = 0; a < activeCount; ++a) {
      const v: number = activeVertices[a]!;
      const pBase: number = v * 3;
      const x: number = points[pBase]!;
      const y: number = points[pBase + 1]!;
      const z: number = points[pBase + 2]!;
      let dx: number = 0;
      let dy: number = 0;
      let dz: number = 0;
      const rowBase: number = v * width;
      for (let slot: number = 0; slot < width; ++slot) {
        const row: number = rowBase + slot;
        const difference: number = differences[row]!;
        if (difference === 0) continue;
        const id: number = boneIndices[row]!;
        const b: number = 16 * id;
        const u: number = inverse[b]! * x +
          inverse[b + 4]! * y +
          inverse[b + 8]! * z +
          inverse[b + 12]!;
        const v0: number = inverse[b + 1]! * x +
          inverse[b + 5]! * y +
          inverse[b + 9]! * z +
          inverse[b + 13]!;
        const w: number = inverse[b + 2]! * x +
          inverse[b + 6]! * y +
          inverse[b + 10]! * z +
          inverse[b + 14]!;
        const m: ArrayLike<number> = world[joints[id]!]!;
        dx += difference * (m[0]! * u + m[4]! * v0 + m[8]! * w + m[12]!);
        dy += difference * (m[1]! * u + m[5]! * v0 + m[9]! * w + m[13]!);
        dz += difference * (m[2]! * u + m[6]! * v0 + m[10]! * w + m[14]!);
      }
      if (dx === 0 && dy === 0 && dz === 0 && maximum >= 0) continue;
      const residual: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
      if (residual > maximum) {
        maximum = residual;
        vertex = v;
      }
    }
  } else {
    for (let v: number = 0; v < vertexCount; ++v) {
      const pBase: number = v * 3;
      const x: number = points[pBase]!;
      const y: number = points[pBase + 1]!;
      const z: number = points[pBase + 2]!;
      let dx: number = 0;
      let dy: number = 0;
      let dz: number = 0;
      const rowBase: number = v * width;
      for (let slot: number = 0; slot < width; ++slot) {
        const row: number = rowBase + slot;
        const difference: number = differences[row]!;
        if (difference === 0) continue;
        const id: number = boneIndices[row]!;
        const b: number = 16 * id;
        const u: number = inverse[b]! * x +
          inverse[b + 4]! * y +
          inverse[b + 8]! * z +
          inverse[b + 12]!;
        const v0: number = inverse[b + 1]! * x +
          inverse[b + 5]! * y +
          inverse[b + 9]! * z +
          inverse[b + 13]!;
        const w: number = inverse[b + 2]! * x +
          inverse[b + 6]! * y +
          inverse[b + 10]! * z +
          inverse[b + 14]!;
        const m: ArrayLike<number> = world[joints[id]!]!;
        dx += difference * (m[0]! * u + m[4]! * v0 + m[8]! * w + m[12]!);
        dy += difference * (m[1]! * u + m[5]! * v0 + m[9]! * w + m[13]!);
        dz += difference * (m[2]! * u + m[6]! * v0 + m[10]! * w + m[14]!);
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
