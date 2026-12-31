import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A fixed internal passage through a body, carrying width, height and depth. */
export function declareContactWay(input: AutoMovieArchetypeContact.IWayInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "way",
    width: input.width,
    height: input.height,
    depth: input.depth,
  }));
}
