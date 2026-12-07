import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IMomentumPart } from "./IMomentumPart";
import { prepareMomentumPart } from "./prepareMomentumPart";

export function prepareResolveMomentumParts(
  model: IAutoMovieResolveCenterOfMass.IModel,
): (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieCombinePhysicalMassProperties.IPart[] {
  const pose: readonly IMomentumPart[] = model.segments.map(
    prepareMomentumPart,
  );
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieCombinePhysicalMassProperties.IPart[] =>
    pose.map(
      (
        part: IMomentumPart,
      ): IAutoMovieCombinePhysicalMassProperties.IPart => part(bones),
    );
}
