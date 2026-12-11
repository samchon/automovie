import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFriction } from "../../core/AutoMovieArchetypeFriction";
import { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

/** Read the supported coefficient pair for the two declared contact surfaces. */
export function resolveModelPartFriction(material: AutoMovieArchetypeFriction.Material | null, archetype: string, label: string, part: string, surfaces: AutoMovieArchetype.IProps<string, string>["surfaces"], against: AutoMovieArchetypeFriction.Material): AutoMovieArchetypeFriction.ICoefficients {
  if (material === null)
    throw AutoMovieArchetypeFriction.undeclared(
      archetype,
      label,
      part,
      surfaces,
    );
  return readArchetypeOperation(AutoMovieArchetypeMaterial.friction(material, against, archetype));
}
