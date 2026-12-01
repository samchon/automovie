import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanDrinkingArmRead } from "./AutoMovieMotionHumanDrinkingArm";
import { humanDrinkingSwivelRanged } from "./AutoMovieMotionHumanDrinkingSwivel";
import type { IHumanDrinkingSwivelRanged } from "./AutoMovieMotionHumanDrinkingSwivel";
import { HUMAN_TOUCH_UPRIGHT_SPAN } from "./AutoMovieMotionHumanTouchUpright";
import type { IHumanDrinkingPool } from "./IHumanDrinkingPool";

/*
 * A pool for one search.
 * Parameter body: The body.
 * Parameter posture: The posture the arm is solved on.
 * Parameter side: The hand.
 * Parameter sides: How many sides of the vessel's rim the search tries; 1 when
 * absent.
 * Parameter span: The facings' turn either way of head on, degrees;
 * `HUMAN_TOUCH_UPRIGHT_SPAN` when absent.
 * Returns: The pool, its bound not yet prepared.
 */
export function motionHumanDrinkingPool(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  sides: number = 1,
  span: number = HUMAN_TOUCH_UPRIGHT_SPAN,
): IHumanDrinkingPool {
  const range: IHumanDrinkingSwivelRanged =
    humanDrinkingSwivelRanged(body, posture, side);
  function ranged(): IHumanDrinkingSwivelRanged {
    return range;
  }
  return {
    read: prepareHumanDrinkingArmRead(body, side),
    bounds: (): (point: IAutoMovieVector3, hint: IAutoMovieVector3) => IAutoMovieVector3 =>
      ranged().hint,
    admits: (): IHumanDrinkingSwivelRanged["admits"] =>
      ranged().admits,
    sides,
    span,
  };
}

/*
 * What every candidate of one drinking search shares while the body, the hand
 * and the posture the arm is solved on stay fixed: the fitted-arm reader, the
 * drinking range's swivel bound and the nearest arm tried, so a search over
 * several sides of a vessel's rim (`handToFaceVessel`) prepares them once and
 * its refusal reports the nearest arm of every side.
 */
