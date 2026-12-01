import type {
  IAutoMovieCollisionActor,
  IAutoMovieSkeletonTopology,
  IAutoMovieViolationCollector,
} from "@automovie/interface";
import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieCapsuleProxy,
} from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics";
import { AutoMovieEngineShapeValidation } from "../AutoMovieEngineShapeValidation";

/*
 * Validate every capsule of one actor against its own rig, one violation per
 * fault (all capsules are checked so a correction round sees them together).
 * Returns whether the actor's capsules are all usable.
 */
export function validateActorCapsules(
  actor: IAutoMovieCollisionActor,
  path: string,
  topology: IAutoMovieSkeletonTopology,
  collector: IAutoMovieViolationCollector,
): boolean {
  const bones: Set<AutoMovieHumanoidBone> = new Set(
    actor.skeleton.bones.map(
      (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
    ),
  );
  const reachable: Set<AutoMovieHumanoidBone> = AutoMovieEngineKinematics.reachableBoneNames(
    actor.skeleton,
    topology,
  );
  let valid: boolean = true;
  actor.capsules.forEach(
    (capsule: IAutoMovieCapsuleProxy, index: number): void => {
      if (
        !AutoMovieEngineShapeValidation.validateCapsule(
          capsule,
          `${path}.capsules[${index}]`,
          bones,
          reachable,
          collector,
        )
      )
        valid = false;
    },
  );
  return valid;
}
