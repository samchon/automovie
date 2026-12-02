import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";
import { prepareHumanLimbBeneathGoal } from "./humanLimbBeneathGoal";

/*
 * What a part beneath holds a limb by: the last of the context's `beneath`
 * parts' limb tracks on it, or posture tracks with a goal for it, whose window
 * holds the second, as the evaluator lays later tracks over earlier ones; none
 * when no part beneath holds the limb then. Each track's input is found once.
 * Parameter context: The occurrence's context.
 * Parameter limb: The limb.
 * Returns: The reader of a second. A limb track that holds the limb is one
 * value at every second of its window.
 */
export function prepareHumanLimbBeneath(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
): (t: number) => IHumanLimbBeneath | undefined {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const inputs: readonly IAutoMovieMotionHumanPreparedInput[] = parts.flatMap(
    (
      part: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
  );
  const posture: IHumanLimbBeneath = {
    limb,
    goal: prepareHumanLimbBeneathGoal(context, { limb }),
  };
  const holds: readonly IHold[] = parts
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanPreparedTrack[] => part.tracks,
    )
    .flatMap((track: IAutoMovieMotionHumanPreparedTrack): IHold[] => {
      if (track.type === "posture")
        return track.channels.includes(limb)
          ? [
              {
                track,
                held: (t: number): boolean =>
                  track.read(t).limbs[limb] !== undefined,
                beneath: posture,
              },
            ]
          : [];
      if (track.type !== "limb" || track.limb !== limb) return [];
      const input: IAutoMovieMotionHumanPreparedInput | undefined =
        track.input === undefined
          ? undefined
          : inputs.find(
              (input: IAutoMovieMotionHumanPreparedInput): boolean =>
                input.name === track.input,
            );
      const hold: Omit<IHumanLimbBeneath, "goal"> = {
        limb,
        track,
        ...(input === undefined ? {} : { input }),
      };
      return [
        {
          track,
          held: (): boolean => true,
          beneath: {
            ...hold,
            goal: prepareHumanLimbBeneathGoal(context, hold),
          },
        },
      ];
    });
  return (t: number): IHumanLimbBeneath | undefined =>
    holds.reduce(
      (
        last: IHumanLimbBeneath | undefined,
        hold: IHold,
      ): IHumanLimbBeneath | undefined =>
        // A track's window keeps both its keys, as the evaluator reads it.
        hold.track.start <= t && t <= hold.track.end && hold.held(t)
          ? hold.beneath
          : last,
      undefined,
    );
}

/* A track that may hold the limb. */
interface IHold {
  track:
    | IAutoMovieMotionHumanPreparedLimb
    | IAutoMovieMotionHumanPreparedPosture;

  /* Whether it holds the limb at a second of its window. */
  held: (t: number) => boolean;

  /* What it holds the limb by. */
  beneath: IHumanLimbBeneath;
}
