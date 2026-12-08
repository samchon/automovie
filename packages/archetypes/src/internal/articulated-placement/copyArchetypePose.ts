import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/** Give a sample its own mutable pose records while sharing the source solids. */
export function copyArchetypePose<Id extends string, D extends string>(
  model: AutoMovieArchetype<Id, D>,
): AutoMovieArchetype<Id, D> {
  return model.reposed(
    model.parts.map((part) => ({
      ...part,
      transform:
        part.transform === null
          ? null
          : AutoMovieArchetypeFrame.copy(part.transform),
    })),
    model.affordances.map((contact) =>
      AutoMovieArchetypeFrame.copy(contact.frame),
    ),
  );
}
