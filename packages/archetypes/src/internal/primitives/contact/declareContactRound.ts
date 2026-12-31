import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { declareContactOf } from "./declareContactOf";

/** A circular face or thick rim about +Y with an open turn about +Y. */
export function declareContactRound(input: AutoMovieArchetypeContact.IRoundInput): AutoMovieArchetypeContact.Site {
  return declareContactOf(contactInput(input, {
    type: "round",
    radius: input.radius,
    ...(input.thickness === undefined ? {} : { thickness: input.thickness }),
  }));
}
