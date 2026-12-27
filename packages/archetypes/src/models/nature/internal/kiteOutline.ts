import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { scaled } from "../../../internal/authored-measures/scaled";
import type { IStandingBodies } from "../../../internal/part-templates/IStandingBodies";
import { AutoMovieArchetypeSketch as Sketch } from "../../core/AutoMovieArchetypeSketch";

/**
 * The surface of a thin leaf in the frame of the box that stands for it, its foot below.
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
  const across: Sketch.ISection = Sketch.section<string>(along(widest), [
    { point: [scaled(0.5, width), scaled(-0.5, thickness)], corner: true },
    { point: [scaled(0.5, width), scaled(0.5, thickness)], corner: true },
    { point: [scaled(-0.5, width), scaled(0.5, thickness)], corner: true },
    { point: [scaled(-0.5, width), scaled(-0.5, thickness)], corner: true },
  ]);
  return Sketch.loft<string>([
    ...(widest > 0 ? [point(0)] : []),
    across,
    point(1),
  ]);
}
