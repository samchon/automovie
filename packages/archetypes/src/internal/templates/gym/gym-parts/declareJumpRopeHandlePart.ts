import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeJumpRopeHandle } from "../../../../templates/gym/AutoMovieArchetypeJumpRopeHandle";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { JUMP_ROPE_HANDLES } from "../training-apparatus/JUMP_ROPE_HANDLES";
import { JUMP_ROPE_REFERENCE } from "../training-apparatus/JUMP_ROPE_REFERENCE";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

/** A round barrel along `Z` over the origin that takes the cord at its `+Z` tip. */
export function declareJumpRopeHandlePart({
  handle = "SR-1",
  length = JUMP_ROPE_HANDLES[handle].handleLength,
  diameter = JUMP_ROPE_REFERENCE.gripDiameter,
  massKg = 0.05,
  material = "composite",
  color = TRAINING_COLORS.jumpRope.handles,
}: AutoMovieArchetypeJumpRopeHandle.IPartParams = {}): IAutoMoviePartAssembly {
  const half: IStandingBodies.Measure = MEASURE.times(0.5, length);
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  return declareStandingBodies({
    base: "handle",
    bodies: {
      handle: {
        solids: {
          barrel: {
            shape: roundRod(length, radius),
            at: [0, 0, MEASURE.times(-1, half)],
            turn: PART_FRAMES.Y_TO_POS_Z,
            material,
            color,
            weight: { type: "measured", kg: massKg },
            drawing: dressOf(TRAINING_DRESSES.jumpRopeHandle, "barrel"),
          },
        },
        sites: {
          grip: {
            turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
            surface: { type: "span", length, radius },
            holds: { turnX: { type: "open" } },
          },
          cordMount: {
            at: [0, 0, half],
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: { type: "point" },
          },
        },
      },
    },
  });
}
