import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchUpright,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanDrinkingArmRead } from "./AutoMovieMotionHumanDrinkingArm";
import { HUMAN_TOUCH_UPRIGHT_SPAN } from "./HUMAN_TOUCH_UPRIGHT_SPAN";
import { humanTouchUprightTilt } from "./humanTouchUprightTilt";
import { humanTouchUprightFacings } from "./humanTouchUprightFacings";

/*
 * The facing an upright vessel's arm reaches best, with its tilt: of the
 * candidate facings, the one whose reached hand keeps the vessel's axis
 * nearest the world's up, the nearest to head on on a tie: two tilts within
 * the joints' tolerance (`AutoMovieEngineRomTolerance`, the resolution a fit meets a
 * rotation to) are one, so a rounding-sized difference between a hand's fit
 * and its mirror's never chooses another facing. A vessel at the lips is
 * `AutoMovieMotionHumanTouchDrink.drinking`'s.
 * Parameter body: The body.
 * Parameter posture: The posture the arm is solved on.
 * Parameter side: The hand.
 * Parameter effector: The effector, whose along direction is the vessel's axis.
 * Parameter place: The region.
 * Parameter hint: The elbow's hint, world.
 * Returns: The facing, a lean of 0 and the tilt.
 */
export function solveHumanTouchUpright(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
): IAutoMovieMotionHumanTouchUpright.IFacing {
  const level: number = Math.hypot(place.normal.x, place.normal.z);
  if (level <= 1e-6) return { facing: place.normal, lean: 0, tilt: 0 };
  const read: ReturnType<typeof prepareHumanDrinkingArmRead> =
    prepareHumanDrinkingArmRead(body, side);
  let best: IAutoMovieVector3 = place.normal;
  let least: number = Infinity;
  for (const facing of humanTouchUprightFacings(place.normal, level, HUMAN_TOUCH_UPRIGHT_SPAN, side)) {
    const error: number = humanTouchUprightTilt(
      body,
      posture,
      side,
      effector,
      place,
      hint,
      facing,
      read,
    );
    if (error < least - AutoMovieEngineRomTolerance) {
      least = error;
      best = facing;
    }
    // A tilt is an angle, never below 0, so once the best is within the
    // tolerance of 0 no later facing can replace it.
    if (least <= AutoMovieEngineRomTolerance) break;
  }
  return { facing: best, lean: 0, tilt: least };
}
