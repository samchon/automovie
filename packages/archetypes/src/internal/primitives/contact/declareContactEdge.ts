import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A sharp working or foothold edge span along +X. */
export function declareContactEdge(input: AutoMovieArchetypeContact.IEdgeInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "edge",
    length: input.length,
  }));
}
