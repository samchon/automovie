import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieCoreGarmentContact as Contact } from "../../garment/AutoMovieCoreGarmentContact";
import { indexedClothEdgeWeights } from "../soft-body-contact/indexedClothEdgeWeights";
import { indexedClothFaceWeights } from "../soft-body-contact/indexedClothFaceWeights";
import { readIndexedClothPoint } from "../soft-body-contact/readIndexedClothPoint";
import { weightIndexedClothStencil } from "../soft-body-contact/weightIndexedClothStencil";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";

type Weights = [number, number, number];

/**
 * Recover point-face and edge-edge witnesses on the admitted end pose.
 * Keep ties, since a parallel face can carry a moment at several corners.
 * Separation itself is independently certified by the interval checker.
 */
export function collectGarmentSupport(
  position: Float64Array,
  cloth: readonly number[],
  wearer: readonly number[],
  clothFace: number,
  skinFace: number,
  clearance: number,
  activation: number,
  guard: number,
  out: Contact.ISupport[],
): void {
  const read = (i: number): Vector => readIndexedClothPoint(position, i);
  const a: Vector[] = cloth.map(read);
  const b: Vector[] = wearer.map(read);
  const limit: number = clearance + activation;
  // Reject the common case of overlapping boxes on separated tangent planes.
  for (const side of [a, b]) {
    const origin: Vector = side[0]!;
    const axis: Vector = cross(subtract(side[1]!, origin), subtract(side[2]!, origin));
    const bound: number = (limit + guard) * Math.hypot(axis.x, axis.y, axis.z);
    const opposite: Vector[] = side === a ? b : a;
    if (opposite.every((p) => dot(axis, subtract(p, origin)) > bound) ||
        opposite.every((p) => dot(axis, subtract(p, origin)) < -bound)) return;
  }
  const first: number = out.length;
  function record(delta: Vector, x: Weights, y: Weights): void {
    const distance: number = Math.hypot(delta.x, delta.y, delta.z);
    if (!(distance > 0 && distance <= limit)) return;
    const normal: Vector = { x: delta.x / distance, y: delta.y / distance, z: delta.z / distance };
    // A closest pair must support both entire triangles on its normal.
    // This excludes a nearby corner whose contact lies inside a face.
    for (const p of a)
      for (const q of b)
        if (dot(normal, subtract(p, q)) < distance - guard) return;
    for (let j: number = first; j < out.length; ++j) {
      const known = out[j]!;
      if (x.every((v, k) => v === known.cloth.weights[k] && y[k] === known.wearer.weights[k])) return;
    }
    out.push({ cloth: { face: clothFace, weights: x }, wearer: { face: skinFace, weights: y },
      normal, gap: distance - clearance });
  }
  for (let i: number = 0; i < 3; ++i) {
    for (const side of [a, b]) {
      const p: Vector = side[i]!;
      const face: Vector[] = side === a ? b : a;
      const weights = indexedClothFaceWeights(p, face[0]!, face[1]!, face[2]!);
      const delta = weightIndexedClothStencil([p, ...face], weights);
      const corner: Weights = [0, 0, 0];
      corner[i] = 1;
      const barycentric: Weights = [-weights[1], -weights[2], -weights[3]];
      if (side === a) record(delta, corner, barycentric);
      else record({ x: -delta.x, y: -delta.y, z: -delta.z }, barycentric, corner);
    }
    for (let j: number = 0; j < 3; ++j) {
      const k: number = (i + 1) % 3;
      const l: number = (j + 1) % 3;
      const weights = indexedClothEdgeWeights(a[i]!, a[k]!, b[j]!, b[l]!);
      const x: Weights = [0, 0, 0];
      const y: Weights = [0, 0, 0];
      x[i] = weights[0];
      x[k] = weights[1];
      y[j] = -weights[2];
      y[l] = -weights[3];
      record(weightIndexedClothStencil([a[i]!, a[k]!, b[j]!, b[l]!], weights), x, y);
    }
  }
}
