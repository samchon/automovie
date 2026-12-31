import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A working point with +Y beyond the tip. */
export function declareContactTip(input: AutoMovieArchetypeContact.IBase): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, { type: "tip" }));
}
