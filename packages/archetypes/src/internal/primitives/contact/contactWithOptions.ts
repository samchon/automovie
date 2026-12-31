import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";

/** Copy authored common site fields onto one constructed site. */
export function contactWithOptions(
  input: AutoMovieArchetypeContact.IBase,
  site: AutoMovieArchetypeContact.Site,
): AutoMovieArchetypeContact.Site {
  return {
    ...site,
    ...(input.material === undefined ? {} : { material: input.material }),
    ...(input.holds === undefined ? {} : { holds: input.holds }),
    ...(input.bears === undefined ? {} : { bears: input.bears }),
    ...(input.project === undefined ? {} : { project: input.project }),
    ...(input.when === undefined ? {} : { when: input.when }),
  };
}
