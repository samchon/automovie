import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/*
 * The prop a hand holds as an action enters, in that hand's own frame: the one
 * reading every action that works with a held thing starts from, whether it
 * brings a glass's lip to the mouth or a blade's point to a target.
 *
 * A held prop is rigid in the hand from the instant its grip closed, so the
 * prop's frame, and with it every point and direction the prop declares, is a
 * constant of the hand's grip frame for as long as it is held. The grip frame
 * is the performance's own: the grip socket's point with the hand bone's
 * rotation, the frame a held prop is carried in. It is read once, at the
 * action's entry, from the displayed prop and the displayed hand, so an action
 * aims what the film shows whichever way the hand took the prop.
 *
 * Whether the hand holds the prop is the entry state's fact
 * (`IHumanEntryState.holds`), never a judgment from how near it lies.
 */
/**
 * A prop in the grip frame of a hand that has not taken it yet: a grasp's
 * candidate wrist, the prop where it lies, the offset the grip would keep
 * once it closed there.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter prop: The prop's subject id.
 * Parameter lying: The prop's world frame.
 * Parameter affordances: The prop's contacts, in its own frame.
 * Returns: The reader of the prop in the grip frame of a candidate hand, from
 * its wrist, world.
 */
export function prepareHumanHeldGrasped(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  prop: string,
  lying: IAutoMovieRigidTransform,
  affordances: readonly IAutoMovieAffordance[],
): (
  wrist: IAutoMovieMotionHumanHeld.IGraspedWrist,
) => IAutoMovieMotionHumanHeld.IHeld {
  const grip: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
  )().point;
  return (
    wrist: IAutoMovieMotionHumanHeld.IGraspedWrist,
  ): IAutoMovieMotionHumanHeld.IHeld => {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      wrist.rotation,
    );
    const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      wrist.point,
      AutoMovieEngineQuaternion.rotateVector(wrist.rotation, grip),
    );
    return {
      prop,
      side,
      frame: {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(lying.position, socket),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(inverse, lying.rotation),
        ),
      },
      affordances,
    };
  };
}
