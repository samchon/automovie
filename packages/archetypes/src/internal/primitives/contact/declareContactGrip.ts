import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A handhold span along +X with an open turn about +X. */
export function declareContactGrip(input: AutoMovieArchetypeContact.IGripInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "grip",
    length: input.length,
    radius: input.radius,
  }));
}
