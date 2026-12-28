import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";

/**
 * The surface of a thin leaf in its local frame, its foot below.
 *
 * @param length From foot to tip, metres.
 * @param width Where it is widest, metres.
 * @param thickness Metres.
 * @param widest Where it is widest, as a share of its length; 0 for a blade that only narrows.
 */
export function kiteOutline(
  length: IStandingBodies.Measure,
  width: IStandingBodies.Measure,
  thickness: IStandingBodies.Measure,
  widest: number,
): IAutoMoviePartLeaf["drawing"] {
  const along = (share: number): IStandingBodies.Measure =>
    scaled(share - 0.5, length);
  const point = (share: number): Sketch.ISection =>
    Sketch.section<string>(along(share), [{ point: [0, 0] }]);
  // Round the shoulders of a leaf between its root, broadest section and tip.
  const across = (share: number, span: number): Sketch.ISection => Sketch.section<string>(along(share), [
    { point: [scaled(0.5 * span, width), scaled(-0.5, thickness)], corner: true },
    { point: [scaled(0.5 * span, width), scaled(0.5, thickness)], corner: true },
    { point: [scaled(-0.5 * span, width), scaled(0.5, thickness)], corner: true },
    { point: [scaled(-0.5 * span, width), scaled(-0.5, thickness)], corner: true },
  ]);
  return Sketch.loft<string>([
    ...(widest > 0 ? [point(0), across(widest / 2, 0.68)] : []),
    across(widest, 1),
    ...(widest > 0 && widest < 1 ? [across((widest + 1) / 2, 0.64)] : []),
    point(1),
  ]);
}
