import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import { keyHumanShuffleFoot } from "./keyHumanShuffleFoot";
import { planHumanShuffle } from "./planHumanShuffle";
import { plantHumanShuffleFoot } from "./plantHumanShuffleFoot";
import { prepareHumanLegTrack } from "./prepareHumanLegTrack";
import { prepareHumanPart } from "./prepareHumanPart";
import { prepareHumanShuffleRoot } from "./prepareHumanShuffleRoot";
import { prepareStepHumanShuffle } from "./stepHumanShuffle";
import { prepareWindowHumanShuffle } from "./windowHumanShuffle";

/*
 * Fighting-stance steps as tracks (`AutoMovieMotionHumanStep.shuffle`): every
 * step moves the stance rigidly, each moving foot is keyed on its swing, the
 * root follows the feet, and each foot holds its last place to the end of the
 * act.
 */
export function prepareHumanShuffle<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  clearance: number,
): IAutoMovieMotionHumanPreparedPart {
  const shuffle: IHumanShuffle = planHumanShuffle(context, props, clearance);
  const feet: IHumanShuffleFeet[] = [
    { left: shuffle.entry.left, right: shuffle.entry.right },
  ];
  const land: (feet: IHumanShuffleFeet, index: number) => IHumanShuffleFeet =
    prepareStepHumanShuffle(context.body, shuffle);
  for (let step: number = 0; step < shuffle.count; ++step)
    feet.push(land(feet[step]!, step));
  const legs: readonly IAutoMovieMotionHumanPreparedLimb[] = (
    ["left", "right"] as const
  )
    .filter(
      (side: AutoMovieHumanSide): boolean =>
        side !== shuffle.free &&
        prepareWindowHumanShuffle(shuffle, side)(0) !== undefined,
    )
    .map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedLimb =>
        prepareHumanLegTrack(context, {
          side,
          keys: keyHumanShuffleFoot(context.body, shuffle, feet, side),
          start: shuffle.lift,
          end: shuffle.duration,
        }),
    );
  return prepareHumanPart({
    tracks: [prepareHumanShuffleRoot(context, shuffle, legs), ...legs],
    contacts: (["left", "right"] as const).flatMap(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedContact[] =>
        plantHumanShuffleFoot(shuffle, side),
    ),
    events: Array.from(
      { length: shuffle.count },
      (_unused: unknown, k: number): IAutoMovieMotionEvent => ({
        name: `step${k + 1}`,
        ratio: (shuffle.lift + (k + 1) * shuffle.span) / shuffle.duration,
      }),
    ),
  });
}
