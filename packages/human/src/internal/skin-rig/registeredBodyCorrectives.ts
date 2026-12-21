import type {
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { bindHumanBodyCorrectives } from "../body-correctives/bindHumanBodyCorrectives";
import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";

export function registeredBodyCorrectives(
  positions: ArrayLike<number>,
  restBones: readonly IAutoMovieResolvedBone[],
  registration: IHumanBodyTemplateRegistration,
  confidence?: Parameters<typeof bindHumanBodyCorrectives>[3],
): IAutoMovieMeshSkinCorrectives {
  const chest: IAutoMovieResolvedBone | undefined = restBones.find(
    (entry: IAutoMovieResolvedBone): boolean => entry.bone === "chest",
  );
  if (!chest) throw new Error("Missing registered thoracic carrier.");
  // The donor network has a fixed input width. Evaluate the removed
  // thoracic channel at its retained parent's turn, including in the
  // rest factors, and keep the trained input order for every child.
  const result: IAutoMovieMeshSkinCorrectives = bindHumanBodyCorrectives(
    positions, [...restBones, { ...chest, bone: "upperChest" }], registration, confidence,
  );
  for (const input of result.joints) {
    if (input.bone === "upperChest") input.bone = "chest";
    if (input.parent === "upperChest") input.parent = "chest";
  }
  return result;
}
