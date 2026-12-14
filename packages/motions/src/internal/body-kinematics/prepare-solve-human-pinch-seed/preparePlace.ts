import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IPlace } from "./IPlace";

/** A pad's world point and unit normal on resolved bones. */
export function preparePlace(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): (bones: IAutoMovieResolvedBones) => IPlace {
  const index: number = AutoMovieCoreBoneIndex[frame.bone];
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    frame,
  );
  return (bones: IAutoMovieResolvedBones): IPlace => {
    const placed: IAutoMovieHumanoidSurfaces.IPlaceResult =
      place(bones[index]!);
    return {
      point: placed.point,
      normal: AutoMovieCoreVector3.normalize(placed.normal),
    };
  };
}
