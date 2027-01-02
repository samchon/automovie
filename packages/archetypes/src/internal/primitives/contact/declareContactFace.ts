import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A striking, display or bearing face with +Y outward. */
export function declareContactFace(input: AutoMovieArchetypeContact.IPatchInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, "radius" in input
    ? { type: "face", radius: input.radius }
    : { type: "face", width: input.width, depth: input.depth }));
}
