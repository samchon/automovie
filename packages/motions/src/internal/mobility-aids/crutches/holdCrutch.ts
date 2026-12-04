import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { HumanHand } from "../../../posture/internal/HumanHand";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";

/*
 * A prop's offset in the grip frame of a hand, from a pose and the prop's
 * world frame: the offset it keeps once the hand takes it there.
 * Parameter body: The body.
 * Parameter pose: The pose.
 * Parameter side: The hand.
 * Parameter prop: The prop's subject.
 * Parameter frame: The prop's world frame.
 * Parameter affordances: The prop's contacts.
 * Returns: The prop in the hand's grip frame.
 */
export function holdCrutch(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
  prop: string,
  frame: IAutoMovieRigidTransform,
  affordances: readonly IAutoMovieAffordance[],
): IAutoMovieMotionHumanHeld.IHeld {
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    HumanHand.frameBones(body, side, "grip"),
  )(pose);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    bones[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand
    ]!.worldRotation,
  );
  return {
    prop,
    side,
    frame: {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(
          frame.position,
          HumanHand.prepareFrame(body, side, "grip")(bones).point,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
      ),
    },
    affordances,
  };
}
