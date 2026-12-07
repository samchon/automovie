import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionWeaponContact,
} from "@automovie/interface";

import type { IResult as IPrepareHumanContextResult } from "../human-performance-aim/prepare-human-context/IResult";
import { release as stationarySeatAdmissionRelease } from "../locomotion/stationary-seat-admission/release";
import type { IHandover as IPreparePaceHumanMotionHandover } from "./prepare-pace-human-motion/IHandover";
import type { IResults as IPreparePaceHumanMotionResults } from "./prepare-pace-human-motion/IResults";
import { handover as preparePaceHumanMotionHandover } from "./prepare-pace-human-motion/handover";
import { prepareLocate } from "./prepareLocate";

/**
 * A placed action's motion prepared again in its own context on the placed
 * film, its timing as it was placed.
 */
export function prepareAgain(
  settle: IPrepareHumanContextResult["settle"],
  { template }: IAutoMovieMotionHumanPlaying,
  context: IAutoMovieMotionHumanActionContext,
  { end, events, decisive, launches }: IAutoMovieMotionHumanPrepared,
  located: ReturnType<ReturnType<typeof prepareLocate>>,
  { arms, seats }: IPreparePaceHumanMotionResults,
): NonNullable<IAutoMovieMotionHumanSegment["prepare"]> {
  return (
    stops: readonly IAutoMovieMotionWeaponContact[],
  ): IAutoMovieMotionHumanPrepared => {
    const handover: IPreparePaceHumanMotionHandover =
      preparePaceHumanMotionHandover({ arms, seats });
    const motion: IAutoMovieMotionHumanPrepared = located({
      ...template({
        ...settle(context),
        handover,
        ...(stops.length === 0 ? {} : { stops }),
      }),
      end,
      events,
      // The settled sweep and capture receipts refer to the placed launches.
      launches,
      ...(decisive === undefined ? {} : { decisive }),
    });
    seats = undefined;
    stationarySeatAdmissionRelease(handover);
    return motion;
  };
}
