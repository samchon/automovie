import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanGripContact } from "./IHumanGripContact";

/** Locate the socket by inverting the grip-to-prop offset. */
export function prepareHumanGripContactGeometry(
  offset: IAutoMovieRigidTransform,
): IHumanGripContact {
  return {
    point: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(offset.rotation),
      AutoMovieEngineVector3.scale(offset.position, -1),
    ),
    rotation: { ...offset.rotation },
  };
}
