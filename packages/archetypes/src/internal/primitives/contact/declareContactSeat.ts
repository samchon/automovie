import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A seat rectangle starting at its front edge and reaching toward -Z. */
export function declareContactSeat(input: AutoMovieArchetypeContact.ISeatInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, {
    type: "seat",
    width: input.width,
    depth: input.depth,
  }));
}
