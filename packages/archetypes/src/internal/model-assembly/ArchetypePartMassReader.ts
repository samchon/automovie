import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/** Resolve one requested part on this edit, retaining only an admitted scalar. */
export type ArchetypePartMassReader = (
  part: string,
  resolve: (id: string) => AutoMovieArchetype.IAdmission<number>,
) => AutoMovieArchetype.IAdmission<number>;
