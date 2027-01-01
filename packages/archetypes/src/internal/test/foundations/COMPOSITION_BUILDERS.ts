/** Additional animal and garment operations, separate from the first set of common builders. */
export const COMPOSITION_BUILDERS = {
  "templates/animals/AutoMovieArchetypeAnimalTack.ts": ["equipment", "lead", "halter", "hobble", "packLoad"],
  "templates/animals/AutoMovieArchetypeLoadCarrier.ts": ["part"],
  "templates/garments/AutoMovieArchetypeShirtDraft.ts": ["draft"],
  "templates/garments/AutoMovieArchetypeShirtTrim.ts": ["collar", "cuffs"],
} as const;
