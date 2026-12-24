import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import { bindHumanBodyCorrectives } from "../body-correctives/bindHumanBodyCorrectives";
import { deriveHumanSkinFolds } from "../body-correctives/deriveHumanSkinFolds";
import { reflectHumanBodyCorrectives } from "../body-correctives/reflectHumanBodyCorrectives";
import { reflectsHumanRest } from "../body-rig/reflectsHumanRest";
import type { IHumanSkinStageObserver } from "../skin-rig/IHumanSkinStageObserver";
import { registeredBodyCorrectives } from "../skin-rig/registeredBodyCorrectives";
import type { IHumanBodySkin } from "./IHumanBodySkin";
import type { IHumanBodySkinInput } from "./IHumanBodySkinInput";
import type { IHumanBodyTemplateRegistration } from "./IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { mirrorHumanSkinWeights } from "./mirrorHumanSkinWeights";
import { packHumanBodySkinWeights } from "./packHumanBodySkinWeights";
import { pairHumanSkinSides } from "./pairHumanSkinSides";
import { transferHumanBodyWeights } from "./transferHumanBodyWeights";

/**
 * Bind the skin of the body: its weights and the correctives of its poses.
 *
 * The answer follows from the input alone, so a preparation may keep it
 * (`IHumanStageKeeper`). The observer sees the work and decides nothing.
 */
export function bindHumanBodySkin(
  input: IHumanBodySkinInput,
  { lap, onSubStage: emitSubStage }: IHumanSkinStageObserver,
): IHumanBodySkin {
  const { positions, coincident, palette, registered, restBones } = input;
  const vertexCount: number = positions.length / 3;
  const binding: IHumanBodyWeightBinding = {
    ...input,
    rows: createHumanBodyWeightDenseRows(vertexCount),
  };
  const registration: IHumanBodyTemplateRegistration | null =
    transferHumanBodyWeights(binding, emitSubStage);
  lap("bodyTransfer");
  const tBodyWeights: number =
    emitSubStage === undefined ? 0 : performance.now();
  const stride = 8 as const;
  const boneIndices: number[] = new Array<number>(vertexCount * stride);
  const weights: number[] = new Array<number>(vertexCount * stride);
  const unbound: readonly number[] = packHumanBodySkinWeights({
    ...binding,
    boneIndices: input.boneIndices,
    weights: input.weights,
    slots: stride,
    outBoneIndices: boneIndices,
    outWeights: weights,
  });
  // Vertices of the two sides answer for each other only on a symmetric rest.
  const pairs: Int32Array = reflectsHumanRest(restBones)
    ? pairHumanSkinSides(positions, coincident)
    : new Int32Array(vertexCount).fill(-1);
  // The donor's shares stay as SOMA-X 01ab5b5 trained its correctives on them.
  if (registration !== null)
    mirrorHumanSkinWeights(binding, pairs, boneIndices, weights);
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "bodyWeights",
      subStage: "pack",
      milliseconds: performance.now() - tBodyWeights,
      counts: {
        vertices: vertexCount,
        stride,
        paletteJoints: palette.length,
      },
    });
  }
  lap("bodyWeights");

  const correctives: IAutoMovieMeshSkinCorrectives | undefined =
    registration === null
      ? undefined
      : registered
        ? {
            ...reflectHumanBodyCorrectives(
              registeredBodyCorrectives(binding, restBones, registration),
              pairs,
            ),
            folds: deriveHumanSkinFolds(binding, restBones),
          }
        : bindHumanBodyCorrectives(binding, restBones, registration);
  return {
    boneIndices,
    weights,
    borrowed: binding.rows.borrowed,
    unbound,
    correctives,
  };
}
