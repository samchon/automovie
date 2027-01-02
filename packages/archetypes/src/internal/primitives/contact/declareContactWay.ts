import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { contactInput } from "./contactInput";
import { AutoMovieArchetypeContactSurface } from "../../../primitives/physics/AutoMovieArchetypeContactSurface";

/** A fixed internal passage through a body, carrying width, height and depth. */
export function declareContactWay(input: AutoMovieArchetypeContact.IWayInput): AutoMovieArchetypeContact.Site {
  return AutoMovieArchetypeContactSurface.of(contactInput(input, {
    type: "way",
    width: input.width,
    height: input.height,
    depth: input.depth,
  }));
}
