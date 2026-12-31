import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";

/** A bending load limit on a round section fixed at one end. */
export function declareContactBears(input: AutoMovieArchetypeContact.IBearsInput): AutoMovieArchetypeContact.Bearing {
  return {
    rupture: input.rupture,
    root: input.root,
  };
}
