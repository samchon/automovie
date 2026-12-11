import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import type { IHumanLimbTrackKeys } from "../prepared-tracks/IHumanLimbTrackKeys";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { createHumanMotionAbort, isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Prepare the limb keys and name an exact reach failure on the authored input. */
export function fitFootCommand(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  command: "bounce" | "slide",
  start: number,
  end: number,
  keys: IHumanLimbTrackKeys["keys"],
  input: IAutoMovieMotionHumanPreparedInput | undefined,
  distance: number | (() => HumanMotionAbort),
): IAutoMovieMotionHumanPreparedLimb {
  try {
    return prepareHumanLimbTrack({
      body: context.body,
      limb: `${side}Leg`,
      start,
      end,
      command: `AutoMovieMotionHumanFoot.${command}`,
      ...(input === undefined ? {} : { input: input.name }),
      ...(context.work === undefined ? {} : { work: context.work }),
      keys,
    });
  } catch (error: unknown) {
    if (!(isHumanMotionAbort(error)) || error.kind !== "reach")
      throw error;
    if (typeof distance === "function") throw distance();
    throw createHumanMotionAbort({
      kind: "reach",
      axis: "along",
      value: distance,
      reason: error.reason,
      fix: "shorten the slide or move the base with the foot",
    });
  }
}
