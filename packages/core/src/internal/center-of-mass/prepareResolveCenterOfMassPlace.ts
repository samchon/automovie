import type {
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveCenterOfMassMean } from "./prepareResolveCenterOfMassMean";
import { prepareResolveCenterOfMassPoint } from "./prepareResolveCenterOfMassPoint";
import { segmentIndices } from "./segmentIndices";

export function prepareResolveCenterOfMassPlace(
  model: IAutoMovieResolveCenterOfMass.IModel,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const indices: readonly number[] = segmentIndices(model);
  const mean: (
    read: (
      segment: IAutoMovieResolveCenterOfMass.ISegment,
      index: number,
    ) => IAutoMovieVector3,
  ) => IAutoMovieVector3 =
    prepareResolveCenterOfMassMean(model);
  const points: readonly ((
    bone: IAutoMovieResolvedBone,
  ) => IAutoMovieVector3)[] = model.segments.map(
    (
      segment: IAutoMovieResolveCenterOfMass.ISegment,
    ): ((bone: IAutoMovieResolvedBone) => IAutoMovieVector3) =>
      prepareResolveCenterOfMassPoint(
        segment,
      ),
  );
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
    mean(
      (
        s: IAutoMovieResolveCenterOfMass.ISegment,
        at: number,
      ): IAutoMovieVector3 => {
        const bone: IAutoMovieResolvedBone | undefined = bones[indices[at]!];
        if (bone === undefined)
          throw new Error(
            `The centre of mass needs the posed bone ${s.bone}`,
          );
        return points[at]!(bone);
      },
    );
}
