import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A circular face or thick rim about +Y with an open turn about +Y. */
export function declareContactRound(input: AutoMovieArchetypeContact.IRoundInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, {
    type: "round",
    radius: input.radius,
    ...(input.thickness === undefined ? {} : { thickness: input.thickness }),
  }));
}
