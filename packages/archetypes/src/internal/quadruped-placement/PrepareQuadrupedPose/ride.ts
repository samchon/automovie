import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IPrepared } from "./IPrepared";
import { prepare } from "./prepare";

/**
 * Prepare the same pose with the private native ride emission surface.
 */
export function ride<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
): IPrepared<Id, D> {
  return prepare(animal, parts, contacts, true);
}
