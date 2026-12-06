import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObjectPlacementSelection,
} from "@automovie/interface";

/**
 * The tagged frame of a placement, for authored props and sampled placement
 * callbacks alike. Untagged frames predate the tag; the type gives each the
 * other frame's fields as `never`, so its `position` tells them apart. The
 * caller's nested rigid components and options are retained.
 */
export function admitHumanObjectPlacement(
  placement: IAutoMovieMotionHumanObject.IPlacement,
): IAutoMovieMotionHumanObjectPlacementSelection {
  if (placement.type !== undefined) return placement;
  return placement.position === undefined
    ? { ...placement, type: "floor" }
    : { ...placement, type: "rigid" };
}
