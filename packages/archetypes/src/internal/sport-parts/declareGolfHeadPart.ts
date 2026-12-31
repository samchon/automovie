import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { golfHeadForm } from "./golfHeadForm";

type Measure = IStandingBodies.Measure;

/**
 * The head of a golf club with the foot of its heel at the origin and its sole level, whose
 * face looks along `+Z` and leans back by its loft.
 */
export function declareGolfHeadPart(input: {
  /** From heel to toe, from the face to the back at half its height, and up. */
  readonly width: Measure;
  readonly depth: Measure;
  readonly height: Measure;

  /** How far the face leans back from upright, degrees. */
  readonly loft: Measure;
  /** Length of the face, its setback and the slope of the sole. */
  readonly faceDepth: Measure;
  readonly setback: Measure;
  readonly lean: Measure;

  /** A back that stands upright behind a body, or one that leans along the face. */
  readonly back: "upright" | "leaning";

  /** The side of `X` that the toe points to. */
  readonly toe: 1 | -1;
  readonly color: string;
  readonly massKg: Measure;
}): IAutoMoviePartAssembly {
  const { width, depth, height, loft, back, toe, color, massKg } = input;
  const half: Measure = MEASURE.times(0.5, depth);
  const fall = MEASURE.times(0.5, input.setback);
  const behind: Measure = back === "upright" ? 0 : fall;
  const middle: Measure = MEASURE.times(MEASURE.times(0.5, toe), width);
  return declareStandingBodies({
    base: "head",
    bodies: {
      head: {
        solids: {
          head: {
            material: "steel",
            color,
            weight: { type: "measured", kg: massKg },
            shape: {
              type: "extrusion",
              // Its side seen from the heel: up the face from the sole and down the back.
              outer: [
                { x: MEASURE.plus(half, fall), y: 0 },
                { x: MEASURE.less(half, fall), y: height },
                { x: MEASURE.times(-1, MEASURE.plus(half, behind)), y: height },
                { x: MEASURE.less(behind, half), y: 0 },
              ],
              depth: width,
            },
            at: [middle, 0, 0],
            turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
            drawing: golfHeadForm(half, fall, back === "upright"),
          },
        },
        sites: {
          head: {
            at: [middle, MEASURE.times(0.5, height), 0],
            // The head's centre points down in the club's frame.
            turn: { turns: [
              { axis: "z", degrees: MEASURE.times(toe, input.lean) },
              { axis: "x", degrees: 180 },
            ] },
            surface: { type: "point" },
          },
          face: {
            at: [middle, MEASURE.times(0.5, height), half],
            // `+X` runs to the heel.
            turn: { turns: [
              { axis: "x", degrees: MEASURE.less(90, loft) },
              { axis: "y", degrees: toe < 0 ? 0 : 180 },
            ] },
            surface: {
              type: "rectangle",
              width,
              depth: input.faceDepth,
            },
          },
        },
      },
    },
  });
}
