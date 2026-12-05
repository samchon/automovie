import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics, AutoMovieEngineVector3 } from "@automovie/engine";
import { IAutoMovieResolvedBones, type IAutoMovieVector3, type AutoMovieHumanoidRegion, type IAutoMovieResolvedBone } from "@automovie/interface";

import type { IRegions as IHumanPerformanceHitsRegions } from "./IRegions";

/**
 * The body's named region whose point lies nearest a world point.
 */
export function prepareNearestRegion(
  frames: IHumanPerformanceHitsRegions,
): (
  bones: IAutoMovieResolvedBones,
  point: IAutoMovieVector3,
) => AutoMovieHumanoidRegion | undefined {
  const indices: readonly number[] = frames.map(
    ([, frame]): number => AutoMovieEngineBoneIndex[frame.bone],
  );
  const points: readonly ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  >[] = frames.map(([, frame]) =>
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      frame,
    ),
  );
  return (
    bones: IAutoMovieResolvedBones,
    point: IAutoMovieVector3,
  ): AutoMovieHumanoidRegion | undefined => {
    let best: AutoMovieHumanoidRegion | undefined;
    let nearest: number = Infinity;
    for (let i: number = 0; i < frames.length; ++i) {
      const [region] = frames[i]!;
      const bone: IAutoMovieResolvedBone | undefined = bones[indices[i]!];
      if (bone === undefined) continue;
      const distance: number = AutoMovieEngineVector3.distance(
        points[i]!(bone),
        point,
      );
      if (best === undefined || distance < nearest) {
        best = region;
        nearest = distance;
      }
    }
    return best;
  };
}
