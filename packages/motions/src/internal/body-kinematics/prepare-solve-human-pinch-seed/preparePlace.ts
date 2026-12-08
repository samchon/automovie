import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IPlace } from "./IPlace";

/** A pad's world point and unit normal on resolved bones. */
export function preparePlace(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): (bones: IAutoMovieResolvedBones) => IPlace {
  const index: number = AutoMovieEngineBoneIndex[frame.bone];
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    frame,
  );
  return (bones: IAutoMovieResolvedBones): IPlace => {
    const placed: IAutoMovieHumanoidSurfaces.IPlaceResult =
      place(bones[index]!);
    return {
      point: placed.point,
      normal: AutoMovieEngineVector3.normalize(placed.normal),
    };
  };
}
