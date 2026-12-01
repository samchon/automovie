import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanDrinkingArmRead } from "./AutoMovieMotionHumanDrinkingArm";
import { humanDrinkingSwivelRanged } from "./AutoMovieMotionHumanDrinkingSwivel";
import type { IHumanDrinkingSwivelRanged } from "./AutoMovieMotionHumanDrinkingSwivel";
import { HUMAN_TOUCH_UPRIGHT_SPAN } from "./AutoMovieMotionHumanTouchUpright";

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
): motionHumanDrinkingPool.IPool {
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
export namespace motionHumanDrinkingPool {
  /*
   * One search's shared preparation and its nearest arm so far.
   */
  export interface IPool {
    /*
     * The fitted-arm reader of the fixed body and hand
     * (`prepareHumanDrinkingArmRead`); every call still fits
     * its own goal.
     */
    read: ReturnType<typeof prepareHumanDrinkingArmRead>;

    /*
     * The drinking range's swivel bound on the fixed posture
     * (`humanDrinkingSwivelBounded`), prepared at its first
     * use.
     */
    bounds: () => (point: IAutoMovieVector3, hint: IAutoMovieVector3) => IAutoMovieVector3;

    /*
     * Whether a wrist's place, world metres, leaves any reaching elbow inside
     * the drinking range on the fixed posture
     * (`IHumanDrinkingSwivelRanged.admits`), the screen a
     * candidate passes before its fit.
     */
    admits: () => IHumanDrinkingSwivelRanged["admits"];

    /*
     * The arm tried so far that lies least past the drinking range
     * (`humanDrinkingArmNearer`); absent before the first.
     */
    nearest?: IAutoMovieMotionHumanDrinkingArm.INearest;

    /*
     * How many sides of the vessel's rim the search tries, 1 for a vessel whose
     * side is fixed.
     */
    sides: number;

    /*
     * The turn either way of head on the facings are tried within, degrees
     * (`humanTouchUprightFacings`).
     */
    span: number;
  }
}
