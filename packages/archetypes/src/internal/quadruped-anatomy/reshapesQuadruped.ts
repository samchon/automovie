import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * True where the author's changes give the animal another size or shape, so that
 * its cohort's measured weight no longer holds. A colour, a foot's material, a
 * joint's range and the coat's own blend change no weight.
 */
export function reshapesQuadruped(
  build: AutoMovieArchetypeQuadrupedBody.IBuild | undefined,
): boolean {
  if (build === undefined) return false;
  return (
    build.withers !== undefined ||
    build.girth !== undefined ||
    Object.keys(build.body ?? {}).some((key) => !WEIGHTLESS.includes(key))
  );
}

/** The body's fields that change no weight. */
const WEIGHTLESS: readonly string[] = ["colors", "foot", "croupBlend"];
