import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A grasp on a handle rolled about the handle's line so its wrist lies nearest
 * a point, the shoulder of the arm that takes it: the free roll a power grip on
 * a cylinder leaves (grasp synthesis treats a cylindrical handle's grasps as
 * one family about its axis, Miller et al. 2003), chosen where the arm's
 * reachable workspace, a sphere about the shoulder, is nearest.
 *
 * Rolling the hand rigidly about the line through the grip point keeps the
 * wrist's offset along the line and turns its offset across it. The wrist comes
 * nearest the shoulder when that across offset points the way the shoulder lies
 * across the line, so the roll is the signed angle between the two across
 * directions, in closed form.
 * Parameter point: The grip point on the handle's line, world metres.
 * Parameter axis: The handle's line, a unit direction.
 * Parameter toward: The point the wrist is brought nearest, world metres.
 * Returns: From the wrist and hand attitude of one grasp on the handle, world,
 * the rolled grasp.
 */
export function prepareHumanGraspRoll(
  point: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): (grasp: IAutoMovieMotionHumanHand.IWrist) => IAutoMovieMotionHumanHand.IWrist {
  function across(v: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(v, axis)),
    );
  }
  const q: IAutoMovieVector3 = across(
    AutoMovieEngineVector3.subtract(toward, point),
  );
  const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (
    grasp: IAutoMovieMotionHumanHand.IWrist,
  ): IAutoMovieMotionHumanHand.IWrist => {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      grasp.point,
      point,
    );
    const p: IAutoMovieVector3 = across(offset);
    if (
      AutoMovieEngineVector3.length(p) < 1e-9 ||
      AutoMovieEngineVector3.length(q) < 1e-9
    )
      return grasp;
    const degrees: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(axis, AutoMovieEngineVector3.cross(p, q)),
        AutoMovieEngineVector3.dot(p, q),
      ) *
        180) /
      Math.PI;
    const roll: IAutoMovieQuaternion = about(degrees);
    return {
      point: AutoMovieEngineVector3.add(
        point,
        AutoMovieEngineQuaternion.rotateVector(roll, offset),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(roll, grasp.rotation),
      ),
    };
  };
}
