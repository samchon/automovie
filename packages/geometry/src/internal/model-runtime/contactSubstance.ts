import type {
  AutoMovieModelMaterial,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import { COMMON_MATERIALS } from "../physical-material/COMMON_MATERIALS";
import { physicalMaterial } from "../physical-material/physicalMaterial";

/**
 * The record of the material that a surface touches. One known by its identifier alone
 * may be stated by another model, so here it has a name and nothing else.
 */
export function contactSubstance(
  material: AutoMovieModelMaterial,
): IAutoMovieModelSubstance {
  return typeof material === "string" && !Object.hasOwn(COMMON_MATERIALS, material)
    ? { id: material }
    : physicalMaterial(material);
}
