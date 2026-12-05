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

/**
 * A crutch in the grip frame of the hand that closes on its handgrip.
 *
 *   The grip socket is on the handgrip, the hand turned as it holds a
 *   front-to-back bar at its side, the fingers down and the palm in (the
 *   suitcase grasp the crutch walk's hands take), with the crutch on its
 *   world frame.
 *
 * @param side The hand.
 * @param c The crutch.
 * @param frame The crutch's world frame as the hand closes on it.
 * @param yaw The heading the hand faces, degrees.
 * @param prop The crutch's subject.
 * @param affordances Its contacts.
 * @returns The crutch in the hand's grip frame.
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
