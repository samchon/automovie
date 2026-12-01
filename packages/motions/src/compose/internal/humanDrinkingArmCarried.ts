import { AutoMovieEngineMath, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouch,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanTouchEffectorLocal } from "./humanTouchEffectorLocal";

/*
 * The hand's world rotation on the way to a vessel's place and back
 * (`IAutoMovieMotionHumanArmCarry.ICarry.attitude`): the hand the carry's blend
 * gives, turned by the shortest arc that brings the vessel's axis onto the
 * axis asked at that second. The touch's goal holds the vessel leaned as at
 * the lips, so the arm is carried toward the arm that drinks; the vessel
 * shows the share of the lean its goal's end shows (the goal as its fit
 * reaches it) that `tipped` gives at the carry's weight, from upright (none
 * until the last `AutoMovieMotionHumanTouch.TIP` of the way). The asked axis
 * is the one the held end shows, turned toward that along their shortest arc
 * by the carry's weight: a glass held upright stays upright until it tips at
 * the lips, a hand hanging with an implied vessel turns it up as the arm
 * rises instead of turning over in the frame the carry leaves it, and the
 * hand joins the fit at the lips without the step the fit's own reach (a few
 * degrees short of the asked lean) would leave if the goal's asked axis were
 * sought. The swing is removed and the blend's twist about the axis kept (a
 * swing-twist split), so the arm is asked no more than the axis needs. A
 * blend of the wrist's angles does not hold a world attitude, since the
 * forearm turns under the hand on the way.
 * Parameter touch: The touch: its body, hand, effector and held rotation. The
 * vessel's axis in the hand is the one its held rotation stands upright, or
 * without one the effector's along axis, which an upright lay stands on the
 * world's up.
 * Parameter tipped: The share of the lean at the goal's end the vessel shows at a
 * weight of the carry, in [0, 1].
 * Returns: The rotation at a posture, a second, the blend's hand rotation,
 * the two ends' and the carry's weight, world.
 */
export function humanDrinkingArmCarried(
  touch: Pick<IAutoMovieMotionHumanTouch.ITouch, "body" | "side" | "rest" | "effector" | "held">,
  tipped: (weight: number) => number,
): (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  hand: IAutoMovieQuaternion,
  start: IAutoMovieQuaternion,
  end: IAutoMovieQuaternion,
  weight: number,
) => IAutoMovieQuaternion {
  const { body, side } = touch;
  const axis: IAutoMovieVector3 =
    touch.held === undefined
      ? humanTouchEffectorLocal(body, side, touch.effector)
          .forward
      : AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(touch.held),
          {
            x: 0,
            y: 1,
            z: 0,
          },
        );
  return (
    _posture: IAutoMovieMotionHumanPosture,
    _seconds: number,
    hand: IAutoMovieQuaternion,
    start: IAutoMovieQuaternion,
    end: IAutoMovieQuaternion,
    weight: number,
  ): IAutoMovieQuaternion => {
    // The vessel's axis tipped from upright by its share of the goal's
    // end's lean, then the axis the held end shows turned toward it by the
    // carry's weight, each along the shortest arc.
    function toward(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      share: number,
    ): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.slerp(
          AutoMovieEngineQuaternion.identity(),
          AutoMovieEngineMath.rotationBetween(a, b),
          share,
        ),
        a,
      );
    }
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const from: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      start,
      axis,
    );
    const wanted: IAutoMovieVector3 = toward(
      from,
      toward(
        up,
        AutoMovieEngineQuaternion.rotateVector(end, axis),
        tipped(weight),
      ),
      weight,
    );
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineMath.rotationBetween(
          AutoMovieEngineQuaternion.rotateVector(hand, axis),
          wanted,
        ),
        hand,
      ),
    );
  };
}
