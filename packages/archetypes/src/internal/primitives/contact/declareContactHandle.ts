import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A handle span along +X with no open turn. */
export function declareContactHandle(input: AutoMovieArchetypeContact.IHandleInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "handle",
    length: input.length,
    radius: input.radius,
  }));
}
