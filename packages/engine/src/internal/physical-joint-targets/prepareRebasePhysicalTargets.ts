import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { add } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";

export function prepareRebasePhysicalTargets(
  root: string,
): (
  targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
  pose: IAutoMovieRigidTransform,
) => Record<string, IAutoMovieRigidTransform> {
  return (
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
    pose: IAutoMovieRigidTransform,
  ): Record<string, IAutoMovieRigidTransform> => {
  /*
   * Rigidly carry a copied articulation from its reference root into a declared
   * root frame, preserving every relative joint transform and fixed anchor.
   */
    const original: IAutoMovieRigidTransform = targets[root]!;
    const delta: IAutoMovieRigidTransform["rotation"] = multiply(
      pose.rotation,
      inverse(original.rotation),
    );
    return Object.fromEntries(
    Object.entries(targets).map(
      ([bone, target]: [string, IAutoMovieRigidTransform]): [
        string,
        IAutoMovieRigidTransform,
      ] => [
        bone,
        {
          position: add(
            pose.position,
            rotateVector(
              delta,
              subtract(target.position, original.position),
            ),
          ),
          rotation: multiply(delta, target.rotation),
        },
      ],
    ),
  );
  };
}
