import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A ledge span along +X with radius half its thickness. */
export function declareContactLedge(input: AutoMovieArchetypeContact.ILedgeInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "ledge",
    length: input.length,
    thickness: input.thickness,
  }));
}
