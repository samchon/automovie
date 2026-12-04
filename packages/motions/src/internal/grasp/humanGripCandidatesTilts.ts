import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { HUMAN_GRIP_CANDIDATES_STEP } from "./HUMAN_GRIP_CANDIDATES_STEP";
import { humanGraspHandOblique } from "../../compose/internal/humanGraspHandOblique";

/*
 * The tilts a round part is taken at in a power grip, degrees: from the
 * untilted grasp to the palm's diagonal (`oblique`), every `STEP` and the
 * diagonal itself, the untilted first.
 */
export function humanGripCandidatesTilts(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number[] {
  const diagonal: number = humanGraspHandOblique(body, side);
  const steps: number = Math.max(
    1,
    Math.ceil(Math.abs(diagonal) / HUMAN_GRIP_CANDIDATES_STEP),
  );
  return Array.from(
    { length: steps + 1 },
    (_: unknown, i: number): number => (diagonal * i) / steps,
  );
}
