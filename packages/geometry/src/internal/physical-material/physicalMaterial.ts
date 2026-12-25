import type {
  AutoMovieModelMaterial,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import { COMMON_MATERIALS } from "./COMMON_MATERIALS";

/** The record of a common material named by its identifier, or the one stated. */
export function physicalMaterial(
  material: AutoMovieModelMaterial,
): IAutoMovieModelSubstance {
  if (typeof material !== "string") {
    if (Object.hasOwn(COMMON_MATERIALS, material.id))
      throw new RangeError(`"${material.id}" is a common material, so a stated one needs another id`);
    return material;
  }
  if (!Object.hasOwn(COMMON_MATERIALS, material))
    throw new RangeError(`Unknown material "${material}": state its record or name one of ${Object.keys(COMMON_MATERIALS).join(", ")}`);
  return COMMON_MATERIALS[material]!;
}
