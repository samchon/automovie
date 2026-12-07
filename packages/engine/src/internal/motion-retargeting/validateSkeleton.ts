import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineValidation } from "../../validation/AutoMovieEngineValidation";
import { validateClinicalJointAxesBasis } from "../kinematics/joint-axes/validateClinicalJointAxesBasis";

export function validateSkeleton(
  label: string,
  skeleton: IAutoMovieSkeleton,
  requiredBones: readonly AutoMovieHumanoidBone[],
  collector: IAutoMovieViolationCollector,
): boolean {
  const previousFindings: number = collector.items.length;
  const path: string = `$input.${label}`;
  const names: readonly (AutoMovieHumanoidBone | null)[] = skeleton.bones.map(
    (bone: IAutoMovieBone): IAutoMovieBone["bone"] => bone.bone,
  );
  function placeOf(name: AutoMovieHumanoidBone): number {
    return names.lastIndexOf(name);
  }

  skeleton.bones.forEach((bone: IAutoMovieBone, i: number): void => {
    const bonePath: string = `${path}.bones[${i}]`;
    if (
      skeleton.bones
        .slice(0, i)
        .some((earlier: IAutoMovieBone): boolean => earlier.bone === bone.bone)
    )
      collector.push(
        "type",
        `${bonePath}.bone`,
        `bone "${bone.bone}" appears more than once in the ${label} skeleton`,
        bone.bone,
      );

    if (bone.axes !== undefined)
      for (const issue of validateClinicalJointAxesBasis(
        bone.axes,
        `${bonePath}.axes`,
      ))
        collector.push("range", issue.path, issue.expected, issue.value);
    AutoMovieEngineValidation.validateTransformScalars({
      transform: bone.rest,
      path: `${bonePath}.rest`,
      label: `${label} bone rest transform`,
      collector,
    });
  });

  for (const bone of skeleton.bones)
    if (bone.parent !== null && placeOf(bone.parent) < 0)
      collector.push(
        "type",
        `${path}.bones[${placeOf(bone.bone)}].parent`,
        `parent bone "${bone.parent}" must be present in the ${label} skeleton`,
        bone.parent,
      );

  for (const bone of requiredBones)
    if (placeOf(bone) < 0)
      collector.push(
        "type",
        `${path}.bones["${bone}"]`,
        `required bone "${bone}" is missing from the ${label} skeleton`,
        bone,
      );
  return collector.items.length === previousFindings;
}
