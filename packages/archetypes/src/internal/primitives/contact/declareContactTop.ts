import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A surface that supports another thing, with +Y up. */
export function declareContactTop(input: AutoMovieArchetypeContact.IPatchInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, "radius" in input
    ? { type: "top", radius: input.radius }
    : { type: "top", width: input.width, depth: input.depth }));
}
