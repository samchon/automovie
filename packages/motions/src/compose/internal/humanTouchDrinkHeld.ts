import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanDrinkingArmNearer } from "./humanDrinkingArmNearer";
import { humanDrinkingArmRefused } from "./humanDrinkingArmRefused";
import { prepareHumanDrinkingArmRead } from "./prepareHumanDrinkingArmRead";
import { humanDrinkingLeanLeast } from "./humanDrinkingLeanLeast";
import { humanDrinkingLeanMisses } from "./humanDrinkingLeanMisses";
import type { IHumanDrinkingLeanMisses } from "./IHumanDrinkingLeanMisses";
import { humanTouchLaidRest } from "./humanTouchLaidRest";
import { humanTouchUprightTip } from "./humanTouchUprightTip";
import { HUMAN_TOUCH_DRINK_LEAN_STEP } from "./HUMAN_TOUCH_DRINK_LEAN_STEP";
import { HUMAN_TOUCH_DRINK_LEAN } from "./HUMAN_TOUCH_DRINK_LEAN";
import { humanTouchDrinkHolds } from "./humanTouchDrinkHolds";

/*
 * The least lean toward the face at which a vessel the hand holds by a kept
 * grasp is brought to the region by a drinking arm, and the wrist's goal
 * there. The grasp fixes the vessel in the hand, so only its lean is free:
 * the hand's rotation at the region is the grasp's turned by the lean
 * (`tip`), and the wrist stands where that rotation puts the vessel's point
 * on the region, as the touch stroke places a held rotation. Leans are tried
 * as `drinking` tries them, every `COARSE` and then every `LEAN_STEP` inside
 * the first admitting bracket up to `LEAN`, each screened by its fit on the
 * posture and admitted by its fit held to its own reference, the arm the
 * stroke shows.
 * Parameter body: The body.
 * Parameter posture: The posture the arm is solved on.
 * Parameter side: The hand.
 * Parameter effector: The effector: the vessel's point in the hand.
 * Parameter place: The region.
 * Parameter hint: The elbow's hint, world.
 * Parameter rotation: The hand's rotation the grasp presents the vessel at the
 * region with, world.
 * Parameter after: Where the vessel is held while the drinker drinks; the arrival
 * alone when absent.
 * Returns: The least admitted lean and the wrist's goal at it.
 * When no lean up to `LEAN` holds a drinking arm.
 */
export function humanTouchDrinkHeld(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  hint: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  after?: IAutoMovieMotionHumanTouchDrink.IAfter,
): IAutoMovieMotionHumanTouchDrink.IHeld {
  const read: ReturnType<typeof prepareHumanDrinkingArmRead> =
    prepareHumanDrinkingArmRead(body, side);
  const laid: IAutoMovieHumanLimbGoal = humanTouchLaidRest(
    body,
    posture,
    side,
    effector,
    place,
    "up",
    hint,
    "upright",
  );
  const contact: IAutoMovieVector3 = laid.contact ?? { x: 0, y: 0, z: 0 };
  const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    laid.point,
    AutoMovieEngineQuaternion.rotateVector(laid.rotation!, contact),
  );
  // The vessel's axis in the hand: the one the grasp stands upright.
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
    { x: 0, y: 1, z: 0 },
  );
  let nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined;
  const missed: IHumanDrinkingLeanMisses =
    humanDrinkingLeanMisses();
  const found: IAutoMovieMotionHumanTouchDrink.IHeld | undefined =
    humanDrinkingLeanLeast(
      (lean: number): IAutoMovieMotionHumanTouchDrink.IHeld | undefined => {
        missed.begin();
        const turned: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              humanTouchUprightTip(place.normal, lean),
              rotation,
            ),
          );
        const goal: IAutoMovieHumanLimbGoal = {
          ...laid,
          rotation: turned,
          point: AutoMovieEngineVector3.subtract(
            at,
            AutoMovieEngineQuaternion.rotateVector(turned, contact),
          ),
        };
        // The same vessel in the drinking phase: the hand keeps the turn
        // and the vessel's point follows the region.
        function later(
          phase: IAutoMovieMotionHumanTouchDrink.IAfter,
        ): IAutoMovieMotionHumanDrinkingArm.IArm {
          const there: IAutoMovieHumanLimbGoal =
            humanTouchLaidRest(
              body,
              phase.posture,
              side,
              effector,
              phase.place,
              "up",
              hint,
              "upright",
            );
          return read(
            phase.posture,
            {
              ...there,
              rotation: turned,
              point: AutoMovieEngineVector3.subtract(
                AutoMovieEngineVector3.add(
                  there.point,
                  AutoMovieEngineQuaternion.rotateVector(
                    there.rotation!,
                    contact,
                  ),
                ),
                AutoMovieEngineQuaternion.rotateVector(turned, contact),
              ),
            },
            true,
            axis,
          );
        }
        const arm: IAutoMovieMotionHumanDrinkingArm.IArm = read(
          posture,
          goal,
          false,
          axis,
        );
        nearest = humanDrinkingArmNearer(
          nearest,
          arm,
          `at a lean of ${lean} degrees`,
          HUMAN_TOUCH_DRINK_LEAN_STEP,
        );
        missed.see(arm);
        return humanTouchDrinkHolds(arm) &&
          humanTouchDrinkHolds(read(posture, goal, true, axis)) &&
          (after === undefined || later(after).tilt <= HUMAN_TOUCH_DRINK_LEAN_STEP)
          ? { lean, goal }
          : undefined;
      },
      missed.least,
    );
  if (found !== undefined) return found;
  throw humanDrinkingArmRefused(
    side,
    `up to ${HUMAN_TOUCH_DRINK_LEAN} degrees in the grasp it was taken up by`,
    nearest!,
  );
}
