import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A ledge span along +X with radius half its thickness. */
export function declareContactLedge(input: AutoMovieArchetypeContact.ILedgeInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, {
    type: "ledge",
    length: input.length,
    thickness: input.thickness,
  }));
}
