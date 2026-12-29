import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { faceRectangle } from "./faceRectangle";

/** A vertical section is clear only if no residual wall projects across it at any required height. */
export function openingSections(
  cut: readonly IAutoMovieVector2[], left: number, right: number, foot: number, height: number,
): IAutoMovieVector3[] {
  const bounds = faceRectangle(cut);
  left = Math.max(left, bounds.left);
  right = Math.min(right, bounds.right);
  if (left >= right || bounds.bottom > foot || bounds.top < foot + height) return [];
  const section = (a: number, b: number): IAutoMovieVector3 => ({ x: b - a, y: height, z: (a + b) / 2 });
  if (bounds.exact) return [section(left, right)];
  const rest = combinePlanarRegions([{ outer: [
    { x: left, y: foot }, { x: right, y: foot }, { x: right, y: foot + height }, { x: left, y: foot + height },
  ] }], [{ outer: cut }], "difference");
  if (!rest.success && !rest.value) throw new RangeError(rest.errors[0]!.reason);
  const spans = (rest.value ?? []).map(({ outer }) => faceRectangle(outer)).sort((a, b) => a.left - b.left);
  const sections: IAutoMovieVector3[] = [];
  for (const span of spans) {
    if (span.left > left) sections.push(section(left, span.left));
    left = Math.max(left, span.right);
  }
  if (right > left) sections.push(section(left, right));
  return sections;
}
