import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanMark } from "./IHumanMark";

/**
 * How far a mark lifts the skin, in millimetres. A fold is negative.
 *
 * A bone goes by its own breadth, a muscle by the radius under the fat, and fat
 * and folds by the fat itself, so no fold is deeper than the fat it lies in. Fat
 * covers a bone and a muscle, a narrow one first.
 *
 * ESTIMATE: no measured law of how fat hides a mark was found. The share
 * `half / hypot(half, layer)` is 1 without fat and falls with the fat's thickness
 * against the mark's width.
 */
export function raiseHumanMark(
  { tissue, height, bone, radius, layer, half }: IHumanMark,
): number {
  if (tissue === "fat") return height * layer;
  if (tissue === "fold") return -Math.min(1, height) * layer;
  const size: number = tissue === "bone" ? bone : Math.max(0, radius - layer);
  return height * size * half / (AutoMovieGeometryMath.hypot(half, layer) || 1);
}
