import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObjectPlacementSelection,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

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

/**
 * The tagged frame of a placement, for authored props and sampled placement
 * callbacks alike. Untagged frames predate the tag; the type gives each the
 * other frame's fields as `never`, so its `position` tells them apart. The
 * caller's nested rigid components and options are retained.
 */
function admitHumanObjectPlacement(
  placement: IAutoMovieMotionHumanObject.IPlacement,
): IAutoMovieMotionHumanObjectPlacementSelection {
  if (placement.type !== undefined) return placement;
  return placement.position === undefined
    ? { ...placement, type: "floor" }
    : { ...placement, type: "rigid" };
}
