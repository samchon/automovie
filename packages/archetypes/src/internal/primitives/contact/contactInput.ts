import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";

/** Combine common authored site fields with one geometry shape. */
export function contactInput(
  input: AutoMovieArchetypeContact.IBase,
  shape: AutoMovieArchetypeContact.IShape,
): AutoMovieArchetypeContact.IInput {
  return {
    frame: input.frame,
    shape,
    ...(input.material === undefined ? {} : { material: input.material }),
    ...(input.holds === undefined ? {} : { holds: input.holds }),
    ...(input.bears === undefined ? {} : { bears: input.bears }),
    ...(input.project === undefined ? {} : { project: input.project }),
    ...(input.when === undefined ? {} : { when: input.when }),
  };
}
