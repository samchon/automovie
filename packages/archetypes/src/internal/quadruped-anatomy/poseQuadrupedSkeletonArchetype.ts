import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";

import type { QuadrupedSkeletonRotation } from "./QuadrupedSkeletonRotation";

/**
 * Pose an animal's real links and explicitly attached parts/contacts by generic
 * FK.
 */
export function poseQuadrupedSkeletonArchetype<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  joints: readonly (QuadrupedSkeletonRotation | undefined)[],
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
  root?: IAutoMovieTransform,
): AutoMovieArchetype<Id, Dimension> {
  const rig: IAutoMovieArticulatedRig<AutoMovieArchetypeQuadrupedBody.Bone> =
    AutoMovieArchetypeQuadrupedSkeleton.prepareOf(animal)(animal);
  const reader: IAutoMovieArticulatedRigReader<AutoMovieArchetypeQuadrupedBody.Bone> =
    AutoMovieEngineKinematics.prepareArticulatedRig(rig);
  const whole: IAutoMovieArticulatedRigReader.IDemand = reader.demand();
  return AutoMovieArchetypeQuadrupedSkeleton.apply(
    animal,
    whole.read(),
    whole.read(joints, root),
    parts,
    contacts,
  );
}
