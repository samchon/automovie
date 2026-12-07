import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAssembleCostumeArmourWearer } from "./IAssembleCostumeArmourWearer";
import { missingCostumeArmour } from "./missingCostumeArmour";

/**
 * A joint's rest position, or the refusal naming the missing joint.
 */
export function restAtCostumeArmour(
  body: IAssembleCostumeArmourWearer,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  const at: IAutoMovieVector3 | undefined =
    body.rest[AutoMovieEngineBoneIndex[bone]];
  if (at === undefined) throw missingCostumeArmour(bone);
  return at;
}
