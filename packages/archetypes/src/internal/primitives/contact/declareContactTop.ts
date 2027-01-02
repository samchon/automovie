import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A surface that supports another thing, with +Y up. */
export function declareContactTop(input: AutoMovieArchetypeContact.IPatchInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, "radius" in input
    ? { type: "top", radius: input.radius }
    : { type: "top", width: input.width, depth: input.depth }));
}
