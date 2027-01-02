import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A handhold span along +X with an open turn about +X. */
export function declareContactGrip(input: AutoMovieArchetypeContact.IGripInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, {
    type: "grip",
    length: input.length,
    radius: input.radius,
  }));
}
