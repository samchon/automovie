import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A surface around or above a body with +Y toward the body. */
export function declareContactWear(input: AutoMovieArchetypeContact.IPatchInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, "radius" in input
    ? { type: "wear", radius: input.radius }
    : { type: "wear", width: input.width, depth: input.depth }));
}
