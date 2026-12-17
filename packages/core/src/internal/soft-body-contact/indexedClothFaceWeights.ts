import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { addScaled as addScaledVector3 } from "../vectors/vector3/addScaled";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import type { IndexedClothStencil } from "./IndexedClothStencil";
import { indexedClothSegmentFraction } from "./indexedClothSegmentFraction";

/** Point-face contact weights, or the nearest edge's outside the face. */
export function indexedClothFaceWeights(
  p: Vector,
  a: Vector,
  b: Vector,
  c: Vector,
): IndexedClothStencil {
  const ab: Vector = subtractVector3(b, a);
  const ac: Vector = subtractVector3(c, a);
  const ap: Vector = subtractVector3(p, a);
  const normal: Vector = crossVector3(ab, ac);
  const norm: number = dotVector3(normal, normal);
  if (norm > 0) {
    const s: number = dotVector3(crossVector3(ap, ac), normal) / norm;
    const t: number = dotVector3(crossVector3(ab, ap), normal) / norm;
    if (s >= 0 && t >= 0 && s + t <= 1) return [1, s + t - 1, -s, -t];
  }
  const corners: Vector[] = [a, b, c];
  let nearest: number = Infinity;
  let weights: [number, number, number, number] = [1, -1, 0, 0];
  for (let i: number = 0; i < 3; ++i) {
    const j: number = (i + 1) % 3;
    const t: number = indexedClothSegmentFraction(corners[i]!, corners[j]!, p);
    const point: Vector = addScaledVector3(
      corners[i]!,
      subtractVector3(corners[j]!, corners[i]!),
      t,
    );
    const distance: number = lengthVector3(subtractVector3(p, point));
    if (distance < nearest) {
      nearest = distance;
      weights = [1, 0, 0, 0];
      weights[i + 1] = t - 1;
      weights[j + 1] = -t;
    }
  }
  return weights;
}
