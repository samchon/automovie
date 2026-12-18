import { AutoMovieCoreModelMaterial } from "@automovie/core";
import type {
  AutoMovieModelMaterial,
  IAutoMovieModelFriction,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { undeclaredFrictionArchetype } from "./undeclaredFrictionArchetype";

/** The measured friction of a part's declared surface against a material. */
export function resolveModelPartFriction(
  material: AutoMovieModelMaterial | null,
  archetype: string,
  label: string,
  part: string,
  surfaces: AutoMovieArchetype.IProps<string, string>["surfaces"],
  against: AutoMovieModelMaterial,
): AutoMovieArchetype.IAdmission<IAutoMovieModelFriction> {
  if (material === null)
    return refusedArchetypeConstruction([
      undeclaredFrictionArchetype(archetype, label, part, surfaces),
    ]);
  const pair: IAutoMovieModelFriction | null =
    AutoMovieCoreModelMaterial.friction(material, against);
  return pair !== null
    ? { success: true, value: pair }
    : refuseArchetypeOperation({
        kind: "parameter",
        archetype,
        axis: "friction",
        value: against,
        feasible: {
          kind: "alternatives",
          values: Object.keys(AutoMovieCoreModelMaterial.FRICTION),
        },
        reason: `no source read here measured the friction of ${material} on ${against}`,
        fix: "name a material whose pair a source measured",
      });
}
