import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";

/** The species of an animal, as its producer published it. */
export function speciesQuadrupedArchetype(animal: AutoMovieArchetypeQuadruped.ISpeciesAnimal): AutoMovieArchetypeQuadruped.ISpecies {
  return AutoMovieArchetypeQuadruped.record(animal).species;
}
