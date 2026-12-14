import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { compose, identity, multiply } from "../matrix/matrix4";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";

export function modelPartMatrices(
  model: IAutoMovieModel,
): Map<IAutoMovieModelPart, number[] | null> {
  // Resolved on the first attached part, so a model without one never pays.
  let bones: IAutoMovieResolvedBone[] | null = null;
  const matrices: Map<IAutoMovieModelPart, number[] | null> = new Map();
  for (const part of model.parts) {
    let matrix: number[] | null =
      part.transform === null
        ? null
        : compose(
            part.transform.translation,
            part.transform.rotation,
            part.transform.scale,
          );
    if (part.attachedBone !== null && model.skeleton !== null && bones === null)
      bones = prepareResolvePose(model.skeleton)({
        skeleton: model.skeleton.id,
        root: null,
        joints: [],
      });
    const bone: IAutoMovieResolvedBone | undefined =
      part.attachedBone === null || bones === null
        ? undefined
        : bones.find(
            (candidate: IAutoMovieResolvedBone): boolean =>
              candidate.bone === part.attachedBone,
          );
    if (bone !== undefined)
      matrix = multiply(
        compose(bone.worldPosition, bone.worldRotation, {
          x: 1,
          y: 1,
          z: 1,
        }),
        matrix ?? identity(),
      );
    matrices.set(part, matrix);
  }
  return matrices;
}
