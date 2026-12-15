import { AutoMovieArchetypeEquineJointLimits } from "../../animals/equine/AutoMovieArchetypeEquineJointLimits";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { readEquineJointLimits } from "./readEquineJointLimits";

/** Compare an independently measured angle in one selected study's convention. */
export function compareEquineJointLimitsArchetype(
  bone: AutoMovieArchetypeQuadrupedBody.Bone,
  studyDoi: AutoMovieArchetypeEquineJointLimits.IStudy["doi"],
  includedAngle: number,
): AutoMovieArchetypeEquineJointLimits.IComparison | null {
  if (includedAngle < 0 || includedAngle > 360)
    throw new RangeError(
      "An equine included angle must be within [0, 360] degrees",
    );

  const reference: AutoMovieArchetypeEquineJointLimits.IReference = readEquineJointLimits(
    bone,
  );
  if (reference.observations === null) return null;
  const observation: AutoMovieArchetypeEquineJointLimits.IObservation | undefined = reference.observations.find(
    (row: AutoMovieArchetypeEquineJointLimits.IObservation): boolean => row.study.doi === studyDoi,
  );
  if (observation === undefined)
    throw new RangeError(
      `The selected study did not measure ${reference.joint}`,
    );

  return {
    observation,
    includedAngle,
    position:
      includedAngle < observation.flexion[0]
        ? "below-flexion-mean"
        : includedAngle > observation.extension[0]
          ? "above-extension-mean"
          : "between-endpoint-means",
    flexionStandardDeviations:
      (includedAngle - observation.flexion[0]) / observation.flexion[1],
    extensionStandardDeviations:
      (includedAngle - observation.extension[0]) / observation.extension[1],
  };
}
