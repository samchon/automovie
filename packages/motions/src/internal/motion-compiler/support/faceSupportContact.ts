import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanKeyedSupportContact } from "../../locomotion/IHumanKeyedSupportContact";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";

/**
 * Turn a contact frame about its own normal until its +Z runs along a heading,
 * so the part can slide ahead or behind along the surface.
 */
export function faceSupportContact(
  contact: Pick<IHumanKeyedSupportContact, "unplaced">,
  frame: IAutoMovieRigidTransform,
  yaw: number,
): IAutoMovieRigidTransform {
  if (contact.unplaced === undefined) return frame;
  const ahead: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(frame.rotation),
    AutoMovieCoreQuaternion.rotateVector(humanFrameTurn(yaw), {
      x: 0,
      y: 0,
      z: 1,
    }),
  );
  return {
    ...frame,
    rotation: AutoMovieCoreQuaternion.multiply(
      frame.rotation,
      humanFrameTurn((Math.atan2(ahead.x, ahead.z) * 180) / Math.PI),
    ),
  };
}
