import type {
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedLift,
  IAutoMovieMotionHumanPartBearPerson,
} from "@automovie/interface";

import type { CarriedPhase } from "./CarriedPhase";
import { HUMAN_CARRIED_COUPLING_PAIRED } from "./HUMAN_CARRIED_COUPLING_PAIRED";
import { HUMAN_CARRIED_KEYS } from "./HUMAN_CARRIED_KEYS";

/** Declare one role of a named carry. Every role states the same keys. */
export function declareHumanCarriedWeight(
  role: IAutoMovieMotionHumanBearing.CoupleRole,
  partners: IAutoMovieMotionHumanBearing.ICouplePartners,
  carry: IAutoMovieMotionHumanCarried.Carry,
  { lift, setDown, down, mass }: IAutoMovieMotionHumanCarriedLift.IParams & {
    mass?: number;
  },
): IAutoMovieMotionHumanPartBearPerson<CarriedPhase | "start" | "end"> {
  const paired: IAutoMovieMotionHumanCarried.Carry | undefined =
    HUMAN_CARRIED_COUPLING_PAIRED[carry];
  return {
    type: "bearPerson",
    props: {
      role,
      partners,
      key: HUMAN_CARRIED_KEYS[carry],
      ...(partners.second === undefined || paired === undefined
        ? {}
        : { secondKey: HUMAN_CARRIED_KEYS[paired] }),
      ...(mass === undefined ? {} : { extra: mass }),
      ...(down === undefined ? {} : { down }),
      start: "held",
      end: "setDown",
      ...(lift === 0 ? {} : { reach: "start" }),
      ...(setDown === undefined || setDown === 0 ? {} : { back: "end" }),
    },
  };
}
