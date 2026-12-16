import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { VOCAL_PROGRAMS } from "./VOCAL_PROGRAMS";

/**
 * Open the jaw and recruit the upper body for a scream or a shout.
 *
 * A scream opens wide over 0.125 s with the head lifted and shoulders
 * raised, then holds 0.875 s. A shout brings the head forward over 0.25 s
 * and holds 0.375 s. Schulman (1989) measured increased jaw movement in
 * loud speech. The timing and joint angles are provisional stage choices.
 * Sound can start at `voice`. A cut to `stand` or `gesture` opens at
 * `recover`, when the 0.375 s return begins.
 *
 * @param context The occurrence with its vocal kind and optional dwell.
 * @returns The visible vocal effort with `voice` as its decisive event, or a
 *   timing finding such as `phases[1].length` for a negative hold.
 * @see https://pubmed.ncbi.nlm.nih.gov/2921412/
 */
export function planHumanVocalize(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpression.IVocalize>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { kind, hold }: AutoMovieMotionHumanExpression.IVocalize = context.params;
  return VOCAL_PROGRAMS[kind](context, hold);
}
