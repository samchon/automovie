import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A single point at its frame with +Y outward. */
export function declareContactPoint(input: AutoMovieArchetypeContact.IBase): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, { type: "point" }));
}
