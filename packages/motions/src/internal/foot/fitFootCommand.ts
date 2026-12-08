import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanLimbTrackKeys } from "../prepared-tracks/IHumanLimbTrackKeys";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";

/** Prepare the limb keys and name an exact reach failure on the authored input. */
export function fitFootCommand(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  command: "bounce" | "slide",
  start: number,
  end: number,
  keys: IHumanLimbTrackKeys["keys"],
  input: IAutoMovieMotionHumanPreparedInput | undefined,
  distance: number | (() => AutoMovieMotionHumanRefusal),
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
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
      throw error;
    if (typeof distance === "function") throw distance();
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "along",
      value: distance,
      reason: error.reason,
      fix: "shorten the slide or move the base with the foot",
    });
  }
}
