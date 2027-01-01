import type { AutoMovieArchetypeQuadruped } from "../../../templates/animals/AutoMovieArchetypeQuadruped";

const kinds = {
  horse: true,
  pony: true,
  donkey: true,
  mule: true,
  dog: true,
  cat: true,
  ox: true,
  camel: true,
  deer: true,
} satisfies Record<AutoMovieArchetypeQuadruped.Kind, true>;

/** All supported species in public selection order. */
export const QUADRUPED_KINDS: readonly AutoMovieArchetypeQuadruped.Kind[] =
  Object.keys(kinds) as AutoMovieArchetypeQuadruped.Kind[];
