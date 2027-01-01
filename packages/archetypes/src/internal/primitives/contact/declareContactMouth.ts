import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A circular passage at its frame with +Y outward and an open turn about +Y. */
export function declareContactMouth(input: AutoMovieArchetypeContact.IMouthInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, {
    type: "mouth",
    radius: input.radius,
    ...(input.thickness === undefined ? {} : { thickness: input.thickness }),
  }));
}
