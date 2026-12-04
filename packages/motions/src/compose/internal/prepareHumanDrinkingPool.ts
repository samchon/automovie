import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_TOUCH_UPRIGHT_SPAN } from "../../internal/touch-placement/HUMAN_TOUCH_UPRIGHT_SPAN";
import type { IHumanDrinkingPool } from "./IHumanDrinkingPool";
import type { IHumanDrinkingSwivelRanged } from "./IHumanDrinkingSwivelRanged";
import { prepareHumanDrinkingArmRead } from "./prepareHumanDrinkingArmRead";
import { prepareHumanDrinkingSwivelRanged } from "./prepareHumanDrinkingSwivelRanged";

/*
 * A pool for one search.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter sides: How many sides of the vessel's rim the search tries; 1 when
 * absent.
 * Parameter span: The facings' turn either way of head on, degrees;
 * `HUMAN_TOUCH_UPRIGHT_SPAN` when absent.
 * Returns: The pool on the posture the arm is solved on.
 */
export function prepareHumanDrinkingPool(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  sides: number = 1,
  span: number = HUMAN_TOUCH_UPRIGHT_SPAN,
): (posture: IAutoMovieMotionHumanPosture) => IHumanDrinkingPool {
  const read: ReturnType<typeof prepareHumanDrinkingArmRead> =
    prepareHumanDrinkingArmRead(body, side);
  const ranged: ReturnType<typeof prepareHumanDrinkingSwivelRanged> =
    prepareHumanDrinkingSwivelRanged(body, side);
  return (posture: IAutoMovieMotionHumanPosture): IHumanDrinkingPool => {
    const range: IHumanDrinkingSwivelRanged = ranged(posture);
    return {
      read,
      bounds: range.hint,
      admits: range.admits,
      sides,
      span,
    };
  };
}

/*
 * What every candidate of one drinking search shares while the body, the hand
 * and the posture the arm is solved on stay fixed: the fitted-arm reader, the
 * drinking range's swivel bound and the nearest arm tried, so a search over
 * several sides of a vessel's rim (`handToFaceVessel`) prepares them once and
 * its refusal reports the nearest arm of every side.
 */
