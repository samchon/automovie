import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A bottom surface inside a hollow, with +Y up into the hollow. */
export function declareContactInside(input: AutoMovieArchetypeContact.IPatchInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, "radius" in input
    ? { type: "inside", radius: input.radius }
    : { type: "inside", width: input.width, depth: input.depth }));
}
