import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanHeld,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { ICrutchContacts } from "./ICrutchContacts";
import { prepareFacing as humanHandPrepareFacing } from "../../hand-placement/human-hand/prepareFacing";

/*
 * A crutch in the grip frame of the hand that closes on its handgrip: the
 * grip socket on the handgrip, the hand turned as it holds a front-to-back
 * bar at its side, the fingers down and the palm in (the suitcase grasp the
 * crutch walk's hands take), with the crutch on its world frame.
 * Parameter side: The hand.
 * Parameter c: The crutch.
 * Parameter frame: The crutch's world frame as the hand closes on it.
 * Parameter yaw: The heading the hand faces, degrees.
 * Parameter prop: The crutch's subject.
 * Parameter affordances: Its contacts.
 * Returns: The crutch in the hand's grip frame.
 */
export function graspCrutch(
  side: AutoMovieHumanSide,
  c: ICrutchContacts,
  frame: IAutoMovieRigidTransform,
  yaw: number,
  prop: string,
  affordances: readonly IAutoMovieAffordance[],
): IAutoMovieMotionHumanHeld.IHeld {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    humanHandPrepareFacing(side, { fingers: "down", palm: "in" })(yaw),
  );
  return {
    prop,
    side,
    frame: {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, c.grip),
          -1,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
      ),
    },
    affordances,
  };
}
