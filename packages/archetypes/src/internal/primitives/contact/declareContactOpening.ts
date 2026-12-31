import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** An opening that spans the sill along +X or forms a rectangle when deep. */
export function declareContactOpening(input: AutoMovieArchetypeContact.IOpeningInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "opening",
    width: input.width,
    height: input.height,
    ...(input.depth === undefined ? {} : { depth: input.depth }),
  }));
}
