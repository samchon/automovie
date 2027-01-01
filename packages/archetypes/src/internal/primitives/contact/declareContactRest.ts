import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A support surface the part stands or lies on, with +Y toward the ground. */
export function declareContactRest(input: AutoMovieArchetypeContact.IPatchInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, "radius" in input
    ? { type: "rest", radius: input.radius }
    : { type: "rest", width: input.width, depth: input.depth }));
}
