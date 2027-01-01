import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A handle span along +X with no open turn. */
export function declareContactHandle(input: AutoMovieArchetypeContact.IHandleInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, {
    type: "handle",
    length: input.length,
    radius: input.radius,
  }));
}
