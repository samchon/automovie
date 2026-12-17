import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import { QuadrupedRecord } from "../quadruped-placement/QuadrupedRecord";

/** The species of an animal, as its producer published it. */
export function speciesQuadrupedArchetype(
  animal: AutoMovieArchetypeQuadruped.ISpeciesAnimal,
): AutoMovieArchetypeQuadruped.ISpecies {
  return QuadrupedRecord(animal).species;
}
