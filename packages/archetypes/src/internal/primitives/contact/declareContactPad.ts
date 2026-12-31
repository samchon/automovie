import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A rectangular support or contact pad in the XZ plane. */
export function declareContactPad(input: AutoMovieArchetypeContact.IPadInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "pad",
    width: input.width,
    depth: input.depth,
  }));
}
