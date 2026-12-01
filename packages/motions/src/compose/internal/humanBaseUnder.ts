import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { humanBaseStill } from "./humanBaseStill";

/*
 * The base of an action that may be performed over another: the carrier's
 * posture, instant by instant, when the action is an overlay, and otherwise
 * the posture it was entered in, held on the supports given.
 * Parameter context: The action's context.
 * Parameter duration: Seconds; the composed action's clock lasts as long.
 * Parameter contacts: The supports a held base stands on, shares of the duration;
 * when absent, the supports the body rests on at the entry, held
 * throughout. A carrier declares its own.
 * Returns: The plan.
 */
export function humanBaseUnder(
  context: Pick<IAutoMovieMotionHumanActionContext, "carrier"> & {
    entry: Pick<IAutoMovieMotionHumanEntryState, "posture" | "supports">;
  },
  duration: number,
  contacts?: readonly IAutoMovieMotionHumanContactWindow[],
): IAutoMovieMotionHumanActionPlan {
  const carrier: IAutoMovieMotionHumanActionContext.ICarrier | undefined =
    context.carrier;
  if (carrier === undefined)
    return humanBaseStill(
      duration,
      context.entry.posture,
      contacts ??
        context.entry.supports.map(
          (s): IAutoMovieMotionHumanContactWindow => ({
            ...s,
            from: 0,
            to: 1,
          }),
        ),
    );
  return {
    duration,
    events: [],
    contacts: [],
    posture: (
      seconds: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      resolution?: IAutoMoviePoseResolution.ISource,
      projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
    ): IAutoMovieMotionHumanPosture =>
      carrier.posture(seconds, channels, resolution, projection),
  };
}
