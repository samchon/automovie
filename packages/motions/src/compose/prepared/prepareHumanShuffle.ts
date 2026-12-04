import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import type { IHumanShuffleFeet } from "../../internal/locomotion-shuffle/IHumanShuffleFeet";
import { keyHumanShuffleFoot } from "../../internal/locomotion-shuffle/keyHumanShuffleFoot";
import { placeRangedShuffleLeg } from "../../internal/locomotion-shuffle/placeRangedShuffleLeg";
import { planHumanShuffle } from "../../internal/locomotion-shuffle/planHumanShuffle";
import { plantHumanShuffleFoot } from "../../internal/locomotion-shuffle/plantHumanShuffleFoot";
import { prepareHumanLegTrack } from "./prepareHumanLegTrack";
import { prepareHumanPart } from "./prepareHumanPart";
import { prepareHumanShuffleRoot } from "../../internal/locomotion-shuffle/prepareHumanShuffleRoot";
import { prepareRangedShuffleFoot } from "../../internal/locomotion-shuffle/prepareRangedShuffleFoot";
import { prepareRangedShuffleToes } from "../../internal/locomotion-shuffle/prepareRangedShuffleToes";
import { prepareStepHumanShuffle } from "../../internal/locomotion-shuffle/prepareStepHumanShuffle";
import { prepareWindowHumanShuffle } from "../../internal/locomotion-shuffle/prepareWindowHumanShuffle";
import type { IHumanShuffle } from "../../internal/locomotion-shuffle/IHumanShuffle";
import type { IHumanShuffleFootWindows } from "../../internal/locomotion-shuffle/IHumanShuffleFootWindows";
import type { IHumanShuffleSpan } from "../../internal/locomotion-shuffle/IHumanShuffleSpan";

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
  const feetWindows: readonly IHumanShuffleFootWindows[] = (["left", "right"] as const)
    .filter((side: AutoMovieHumanSide): boolean => side !== shuffle.free)
    .map((side: AutoMovieHumanSide): IHumanShuffleFootWindows => {
      const window: ReturnType<typeof prepareWindowHumanShuffle> =
        prepareWindowHumanShuffle(shuffle, side);
      return {
        side,
        windows:
          window === undefined
            ? []
            : Array.from(
                { length: shuffle.count },
                (_unused: unknown, index: number): IHumanShuffleSpan =>
                  window(index),
              ),
      };
    });
  const legs: readonly IAutoMovieMotionHumanPreparedLimb[] = feetWindows
    .filter(
      ({ side, windows }: IHumanShuffleFootWindows): boolean =>
        windows.length !== 0 || context.entry.feet[side].planted,
    )
    .map(
      ({ side, windows }: IHumanShuffleFootWindows): IAutoMovieMotionHumanPreparedLimb =>
        prepareHumanLegTrack(context, {
          side,
          keys:
            windows.length === 0
              ? [
                  {
                    type: "stop",
                    time: shuffle.lift,
                    ankle: shuffle.entry[side].ankle,
                    rotation: shuffle.entry[side].rotation,
                  },
                ]
              : keyHumanShuffleFoot(context.body, shuffle, feet, side, windows),
          start: shuffle.lift,
          end: shuffle.end,
        }),
    );
  const initial: IAutoMovieMotionHumanPreparedRoot = prepareHumanShuffleRoot(
    context,
    shuffle,
    legs,
    feetWindows,
  );
  const ranged: readonly IAutoMovieMotionHumanPreparedLimb[] =
    legs.map((leg: IAutoMovieMotionHumanPreparedLimb): IAutoMovieMotionHumanPreparedLimb => {
        const side: AutoMovieHumanSide = leg.limb === "leftLeg" ? "left" : "right";
        const windows: readonly IHumanShuffleSpan[] = feetWindows.find(
          (foot: IHumanShuffleFootWindows): boolean => foot.side === side,
        )!.windows;
        if (
          side === shuffle.pivot ||
          (side !== shuffle.first && shuffle.drag) ||
          windows.length === 0
        )
          return leg;
        return prepareRangedShuffleFoot(context, side, initial, leg, windows);
    });
  const changed: boolean = ranged.some(
    (leg, index): boolean => leg !== legs[index],
  );
  const root: IAutoMovieMotionHumanPreparedRoot = changed
    ? prepareHumanShuffleRoot(context, shuffle, legs, feetWindows, ranged)
    : initial;
  const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] = changed
    ? ranged.flatMap((leg, index): IAutoMovieMotionHumanPreparedTrack[] => [
        placeRangedShuffleLeg(context, root, leg),
        ...(leg === legs[index] ? [] : [prepareRangedShuffleToes(context, legs[index]!, leg)]),
      ])
    : legs;
  return prepareHumanPart({
    tracks: [root, ...tracks],
    contacts: feetWindows.flatMap(
      ({ side, windows }: IHumanShuffleFootWindows): IAutoMovieMotionHumanPreparedContact[] =>
        plantHumanShuffleFoot(shuffle, side, windows),
    ),
    events: Array.from(
      { length: shuffle.count },
      (_unused: unknown, k: number): IAutoMovieMotionEvent => ({
        name: `step${k + 1}`,
        time: shuffle.lift + (k + 1) * shuffle.span,
      }),
    ),
  });
}
