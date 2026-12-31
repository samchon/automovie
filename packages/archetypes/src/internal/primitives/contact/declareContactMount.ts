import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** An attachment point with +Y outward. */
export function declareContactMount(input: AutoMovieArchetypeContact.IBase): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, { type: "mount" }));
}
