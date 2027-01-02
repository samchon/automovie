import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A rectangular support or contact pad in the XZ plane. */
export function declareContactPad(input: AutoMovieArchetypeContact.IPadInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, {
    type: "pad",
    width: input.width,
    depth: input.depth,
  }));
}
