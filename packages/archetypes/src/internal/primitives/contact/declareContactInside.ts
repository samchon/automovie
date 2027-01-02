import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A bottom surface inside a hollow, with +Y up into the hollow. */
export function declareContactInside(input: AutoMovieArchetypeContact.IPatchInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, "radius" in input
    ? { type: "inside", radius: input.radius }
    : { type: "inside", width: input.width, depth: input.depth }));
}
