import type {
  AutoMovieModelMaterial,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

import { physicalMaterial } from "../physical-material/physicalMaterial";
import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";
import { addSubstance } from "./addSubstance";
import { checkModelSubstance } from "./checkModelSubstance";

/**
 * Resolve every material the model names, reporting an unknown identifier and a
 * property no test could have measured. An unknown one reads as undefined, and a record
 * is read without such a property. The records the model states itself are added to
 * `stated`.
 */
export function checkModelMaterials(
  input: IModelInput, stated: Map<string, IAutoMovieModelSubstance>, issues: ModelIssues,
): (
  material: AutoMovieModelMaterial | undefined,
) => IAutoMovieModelSubstance | undefined {
  const known: Map<AutoMovieModelMaterial, IAutoMovieModelSubstance> = new Map();
  const seen: Set<AutoMovieModelMaterial> = new Set();
  for (const key of ["material", "rests", "ground"] as const)
    check(input.physics?.[key], ["physics", key]);
  for (const [index, part] of input.parts.entries())
    check(part.surface, ["parts", input.partIndices?.[index] ?? index, "surface"]);
  return (material) => material === undefined ? undefined : known.get(material);

  function check(
    material: AutoMovieModelMaterial | undefined,
    path: readonly (string | number)[],
  ): void {
    if (material === undefined || seen.has(material)) return;
    seen.add(material);
    try {
      const found = typeof material === "string"
        ? physicalMaterial(material)
        : checkModelSubstance(material, path, issues);
      known.set(material, found);
      if (typeof material !== "string") addSubstance(stated, found);
    } catch (error) {
      issues.collect(error, "model.material", path);
    }
  }
}
