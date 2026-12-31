import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A seat rectangle starting at its front edge and reaching toward -Z. */
export function declareContactSeat(input: AutoMovieArchetypeContact.ISeatInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "seat",
    width: input.width,
    depth: input.depth,
  }));
}
