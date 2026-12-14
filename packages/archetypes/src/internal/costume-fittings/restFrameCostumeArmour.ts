import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IAssembleCostumeArmourWearer } from "./IAssembleCostumeArmourWearer";
import { missingCostumeArmour } from "./missingCostumeArmour";
import { restAtCostumeArmour } from "./restAtCostumeArmour";

/**
 * A bone's rest frame in the world: its rest joint and its rotation chained
 * from the root.
 */
export function restFrameCostumeArmour(
  body: IAssembleCostumeArmourWearer,
  bone: AutoMovieHumanoidBone,
): AutoMovieArchetype.IAdmission<IAutoMovieTransform> {
  const translated = restAtCostumeArmour(body, bone);
  if (!translated.success) return translated;
  const chain: IAutoMovieQuaternion[] = [];
  for (let current: AutoMovieHumanoidBone | null = bone; current !== null; ) {
    const record: IAutoMovieBone | undefined =
      body.bones[AutoMovieCoreBoneIndex[current]];
    if (record === undefined)
      return { success: false, value: null, errors: [missingCostumeArmour(current)] };
    chain.push(record.rest.rotation);
    current = record.parent;
  }
  const rotation: IAutoMovieQuaternion = chain.reduceRight(
    (
      world: IAutoMovieQuaternion,
      local: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => AutoMovieCoreQuaternion.multiply(world, local),
    AutoMovieCoreQuaternion.identity(),
  );
  return {
    success: true,
    value: {
      translation: translated.value,
      rotation: AutoMovieCoreQuaternion.normalize(rotation),
      scale: { ...AutoMovieArchetypeFrame.UNIT },
    },
  };
}
