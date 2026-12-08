import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObjectPlacementSelection,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { admitHumanObjectPlacement } from "./prepare-human-object-frame/admitHumanObjectPlacement";

/** Prepare a world-frame reader for floor and rigid placements. */
export function prepareHumanObjectFrame(): (
  placement: IAutoMovieMotionHumanObject.IPlacement,
) => IAutoMovieRigidTransform {
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (
    placement: IAutoMovieMotionHumanObject.IPlacement,
  ): IAutoMovieRigidTransform => {
    const selected: IAutoMovieMotionHumanObjectPlacementSelection =
      admitHumanObjectPlacement(placement);
    return selected.type === "rigid"
      ? { position: selected.position, rotation: selected.rotation }
      : { position: selected.at, rotation: turn(selected.yaw) };
  };
}
