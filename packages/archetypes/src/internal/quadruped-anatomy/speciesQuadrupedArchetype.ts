import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";

export function speciesQuadrupedArchetype(animal: AutoMovieArchetypeQuadruped.ISpeciesAnimal): AutoMovieArchetypeQuadruped.ISpecies {
  return AutoMovieArchetypeQuadruped.record(animal).species;
}
