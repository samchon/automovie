import type { AutoMovieArchetypeInfant } from "../../../../templates/props/AutoMovieArchetypeInfant";

export const INFANT_REFERENCE: Readonly<
  Record<Exclude<AutoMovieArchetypeInfant.Dimension, "back" | "neck">, number>
> = {
  length: 0.46,
  head: 0.12,
  width: 0.14,
  depth: 0.12,
  mass: 4,
  headMass: 1,
};
