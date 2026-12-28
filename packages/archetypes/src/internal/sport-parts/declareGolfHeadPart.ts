import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MEASURE as M } from "../authored-measures/MEASURE";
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

  /** A back that stands upright behind a body, or one that leans along the face. */
  readonly back: "upright" | "leaning";

  /** The side of `X` that the toe points to. */
  readonly toe: 1 | -1;
  readonly color: string;
  readonly massKg: Measure;
}): IAutoMoviePartAssembly {
  const { width, depth, height, loft, back, toe, color, massKg } = input;
  const half: Measure = M.times(0.5, depth);
  const fall: Measure = M.times(
    0.5,
    M.times(height, M.over(M.sine(loft), M.cosine(loft))),
  );
  const behind: Measure = back === "upright" ? 0 : fall;
  const middle: Measure = M.times(0.5 * toe, width);
  // Half of the turn from upright to the face's own lean.
  const open: Measure = M.times(0.5, M.less(90, loft));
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
                { x: M.plus(half, fall), y: 0 },
                { x: M.less(half, fall), y: height },
                { x: M.times(-1, M.plus(half, behind)), y: height },
                { x: M.less(behind, half), y: 0 },
              ],
              depth: width,
            },
            at: [middle, 0, 0],
            turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
            drawing: golfHeadForm(half, fall, back === "upright"),
          },
        },
        sites: {
          face: {
            at: [middle, M.times(0.5, height), half],
            // `+X` runs to the heel.
            turn: toe < 0
              ? [M.sine(open), 0, 0, M.cosine(open)]
              : [0, M.cosine(open), M.sine(open), 0],
            surface: {
              type: "rectangle",
              width,
              depth: M.over(height, M.cosine(loft)),
            },
          },
        },
      },
    },
  });
}
