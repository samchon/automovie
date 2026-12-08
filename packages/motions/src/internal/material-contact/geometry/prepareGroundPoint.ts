import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { DOWN } from "../../reference-frames/DOWN";

/** Find the lowest exterior point from the displayed bones already read. */
export function prepareGroundPoint(
  body: IAutoMovieMotionHumanActionContext["body"],
  names: readonly AutoMovieHumanoidBone[],
): (shown: IAutoMovieResolvedBones) => IAutoMovieVector3 | undefined {
  const placed = prepareHumanCollidersPlaced(body, names, ({ shapes }) =>
    shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor),
  );
  return (shown): IAutoMovieVector3 | undefined => {
    let lowest: IAutoMovieVector3 | undefined;
    for (const { pose, prepared } of placed(shown)) {
      const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(pose.rotation),
        DOWN,
      );
      for (const anchor of prepared) {
        const { point } = anchor(pose, direction);
        if (lowest === undefined || point.y < lowest.y) lowest = point;
      }
    }
    return lowest;
  };
}
