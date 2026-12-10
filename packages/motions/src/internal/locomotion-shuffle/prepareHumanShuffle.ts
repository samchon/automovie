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

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanFootPitch } from "../foot-support/humanFootPitch";
import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleFeet } from "./IHumanShuffleFeet";
import type { IHumanShuffleFootWindows } from "./IHumanShuffleFootWindows";
import type { IHumanShuffleSpan } from "./IHumanShuffleSpan";
import { keyHumanShuffleFoot } from "./keyHumanShuffleFoot";
import { placeRangedShuffleLeg } from "./placeRangedShuffleLeg";
import { planHumanShuffle } from "./planHumanShuffle";
import { plantHumanShuffleFoot } from "./plantHumanShuffleFoot";
import { prepareHumanShuffleRoot } from "./prepareHumanShuffleRoot";
import { prepareRangedShuffleFoot } from "./prepareRangedShuffleFoot";
import { prepareRangedShuffleToes } from "./prepareRangedShuffleToes";
import { prepareStepHumanShuffle } from "./prepareStepHumanShuffle";
import { prepareWindowHumanShuffle } from "./prepareWindowHumanShuffle";

/**
 * Prepare rigid fighting-stance steps as root and foot tracks.
 *
 * Key each moving foot on its swing, let the root follow the feet, and hold
 * each foot's final place to the end of the action. A pivot foot turns on its
 * ball with the heel up, its toes extended onto the floor.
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
        ...(leg === legs[index]
          ? []
          : [prepareRangedShuffleToes(context, pitchOf(legs[index]!), leg)]),
      ])
    : legs;
  // The pivot's toes lie on the floor while its heel is up on the ball: they
  // extend by the heel's rise from the foot's flat entry pitch.
  const pivoted: IAutoMovieMotionHumanPreparedLimb | undefined =
    shuffle.pivot === undefined
      ? undefined
      : legs.find(
          (leg: IAutoMovieMotionHumanPreparedLimb): boolean =>
            leg.limb === (shuffle.pivot === "left" ? "leftLeg" : "rightLeg"),
        );
  const flat: number | undefined =
    shuffle.pivot === undefined
      ? undefined
      : humanFootPitch(shuffle.entry[shuffle.pivot].rotation);
  return prepareHumanPart({
    tracks: [
      root,
      ...tracks,
      ...(pivoted === undefined || flat === undefined
        ? []
        : [prepareRangedShuffleToes(context, (): number => flat, pivoted)]),
    ],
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

/** A leg track's foot pitch by second, degrees, positive toes up. */
function pitchOf(
  leg: IAutoMovieMotionHumanPreparedLimb,
): (time: number) => number {
  const read: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(leg.rotation);
  return (time: number): number => humanFootPitch(read(time));
}
