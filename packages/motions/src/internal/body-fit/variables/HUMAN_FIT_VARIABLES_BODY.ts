import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJacobian,
} from "@automovie/interface";

import { HUMAN_FIT_ANGLES } from "../HUMAN_FIT_ANGLES";
import type { BODY2 } from "./human-fit-variables-body/BODY2";

/**
 * The whole body's variables, the set a fit moves when none is given: the
 * root's place, its pitch and roll (the heading the law faces kept), then the
 * angles.
 */
export const HUMAN_FIT_VARIABLES_BODY: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
  { kind: "place", axis: "x" },
  { kind: "place", axis: "y" },
  { kind: "place", axis: "z" },
  { kind: "heading", axis: "pitch" },
  { kind: "heading", axis: "roll" },
  ...HUMAN_FIT_ANGLES.map(
    ([bone, axis]: readonly [
      AutoMovieHumanoidBone,
      BODY2,
    ]): IAutoMovieMotionHumanJacobian.IVariable => ({
      kind: "angle",
      bone,
      axis,
    }),
  ),
];
