import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSkinWeightBinding,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanSkinSlotTables } from "./IHumanSkinSlotTables";
import type { IHumanSkinWeightKernel } from "./IHumanSkinWeightKernel";
import { packHumanSkinTop4Weights } from "./packHumanSkinTop4Weights";
import { prepareHumanSkinSlotTables } from "./prepareHumanSkinSlotTables";
import { prepareHumanSkinWeightKernel } from "./prepareHumanSkinWeightKernel";
import { swapSkinJointSide } from "./swapSkinJointSide";

/**
 * Prepare a shape-invariant, bilaterally symmetric skin weight evaluator for a
 * derived Human rig.
 *
 * Weight transition curves follow MPFB2 CC0 `weights.default.json` measured on
 * HM08 (`mpfb2@d9648f3`, `LICENSE.md` section C). Evaluating on canonical `+Z`
 * (anatomical right) and swapping `right* <-> left*` on `-Z` / `.mirror`
 * guarantees exact bilateral mirror symmetry.
 *
 * The head's subtree takes the skin above the neck's ramp whole, on `head`;
 * the skin's preparation divides the face between the head and the jaw by
 * MPFB2's weights carried through the face's binding (`splitHumanFaceUnitJaw`).
 * The mouth's lining takes its bone's past the fornices
 * (`prepareHumanMouthLiningBinding`; generalization.md, Mouth), which bounds the
 * harmonic fill of the rest (`fillHumanMouthLining`).
 */
export function prepareHumanSkinWeightEvaluator(
  rig: IHumanDerivedSkinRig,
  mouth: IAutoMovieHumanOralAnatomy,
): (
  owner: string,
  pointMetres: AutoMovieVector3Tuple,
) => IAutoMovieHumanSkinWeightBinding {
  const kernel: IHumanSkinWeightKernel = prepareHumanSkinWeightKernel(
    rig,
    mouth,
  );
  const palette: AutoMovieSkinJoint[] = [];
  const paletteIndex: Map<AutoMovieSkinJoint, number> = new Map();
  const addJoint = (joint: AutoMovieSkinJoint): number => {
    let slot: number | undefined = paletteIndex.get(joint);
    if (slot === undefined) {
      slot = palette.length;
      palette.push(joint);
      paletteIndex.set(joint, slot);
    }
    return slot;
  };
  const canonicalCount: number = kernel.canonicalJoints.length;
  const directSlot: Int32Array = new Int32Array(canonicalCount);
  const reflectedSlot: Int32Array = new Int32Array(canonicalCount);
  for (let i: number = 0; i < canonicalCount; ++i) {
    const joint: AutoMovieSkinJoint = kernel.canonicalJoints[i]!;
    directSlot[i] = addJoint(joint);
    reflectedSlot[i] = addJoint(swapSkinJointSide(joint));
  }
  const slotTables: IHumanSkinSlotTables = prepareHumanSkinSlotTables(
    palette,
    paletteIndex,
    "hips",
  );
  const accumulated: Float64Array = new Float64Array(palette.length);
  const used: Int32Array = new Int32Array(palette.length);
  const entrySlots: Int32Array = new Int32Array(palette.length);
  const entryWeights: Float64Array = new Float64Array(palette.length);
  const outBones: number[] = [0, 0, 0, 0];
  const outWeights: number[] = [0, 0, 0, 0];
  const ownerCache: Map<string, number> = new Map();

  return (
    owner: string,
    pointMetres: AutoMovieVector3Tuple,
  ): IAutoMovieHumanSkinWeightBinding => {
    let ownerCode: number | undefined = ownerCache.get(owner);
    if (ownerCode === undefined) {
      ownerCode = kernel.classifyOwner(owner);
      ownerCache.set(owner, ownerCode);
    }
    const usedCount: number = kernel.evaluateIntoSlots(
      ownerCode,
      pointMetres[0],
      pointMetres[1],
      pointMetres[2],
      directSlot,
      reflectedSlot,
      accumulated,
      used,
    );
    const discardedMass: number = packHumanSkinTop4Weights(
      accumulated,
      used,
      usedCount,
      slotTables,
      entrySlots,
      entryWeights,
      outBones,
      outWeights,
      0,
    );
    return {
      joints: [
        palette[outBones[0]!]!,
        palette[outBones[1]!]!,
        palette[outBones[2]!]!,
        palette[outBones[3]!]!,
      ],
      weights: [
        outWeights[0]!,
        outWeights[1]!,
        outWeights[2]!,
        outWeights[3]!,
      ],
      discardedMass,
    };
  };
}
