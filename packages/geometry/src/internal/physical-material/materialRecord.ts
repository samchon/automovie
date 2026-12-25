import type {
  AutoMovieModelMaterial,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import { COMMON_MATERIALS } from "./COMMON_MATERIALS";

/**
 * The record of a material: the one stated, else the one of its identifier among `own`,
 * else that of a common material. An identifier that neither knows is a record without
 * properties, because another body may state how it rubs against it.
 */
export function materialRecord(
  material: AutoMovieModelMaterial,
  own: Readonly<Record<string, IAutoMovieModelSubstance>> = {},
): IAutoMovieModelSubstance {
  if (typeof material !== "string") return material;
  if (Object.hasOwn(own, material)) return own[material]!;
  return Object.hasOwn(COMMON_MATERIALS, material)
    ? COMMON_MATERIALS[material]!
    : { id: material };
}
