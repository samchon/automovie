import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import type { IHumanFitTargetsFrameAnchor } from "./IHumanFitTargetsFrameAnchor";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";

/**
 * Express the effector and its turn in the supplied goal frame: the target's
 * index and anchor, then the frame, then the reading.
 */
export function prepareHumanFitTargetsExpressed(
  k: number,
  bone?: AutoMovieHumanoidBone,
): (
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => (r: IHumanFitTargetsReading) => IHumanFitTargetsFrame {
  return (position: IAutoMovieVector3, rotation: IAutoMovieQuaternion) => {
    const inverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(rotation);
    const anchor: IHumanFitTargetsFrameAnchor = { bone, inverse };
    return (r: IHumanFitTargetsReading): IHumanFitTargetsFrame => ({
      point: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(r.points[k]!, position),
      ),
      turn: AutoMovieEngineQuaternion.multiply(inverse, r.turns[k]!),
      anchor,
    });
  };
}
