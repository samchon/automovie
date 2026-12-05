import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Project the sole's cited perimeter frames with the actual foot and toe bones.
 */
export function prepareRopeSkipSolePoints(
  outline: readonly IAutoMovieHumanoidSurfaces.IFrame[],
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
  const indices: number[] = outline.map(
    (frame: IAutoMovieHumanoidSurfaces.IFrame): number =>
      AutoMovieEngineBoneIndex[frame.bone],
  );
  const places: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  >[] = outline.map((frame: IAutoMovieHumanoidSurfaces.IFrame) =>
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      frame,
    ),
  );
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] =>
    places.map((place, k: number) => place(bones[indices[k]!]!).point);
}
