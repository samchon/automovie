import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanGripContact } from "./IHumanGripContact";

/** Locate the socket by inverting the grip-to-prop offset. */
export function prepareHumanGripContactGeometry(
  offset: IAutoMovieRigidTransform,
): IHumanGripContact {
  return {
    point: AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(offset.rotation),
      AutoMovieCoreVector3.scale(offset.position, -1),
    ),
    rotation: { ...offset.rotation },
  };
}
