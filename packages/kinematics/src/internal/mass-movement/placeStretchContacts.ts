import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassStretch } from "./IMassStretch";
import { placeContactAt } from "./placeContactAt";

/** Give the contacts of a stretch where they are at one second as seen from one side. */
export function placeStretchContacts(
  { source: { contacts } }: Pick<IMassStretch, "source" | "begin" | "end">,
  second: number,
  side: AutoMovieCompilerSide,
  placed?: (face: AutoMovieKinematicsMassSupport.IContact) => void,
): readonly AutoMovieKinematicsMassSupport.IContact[] {
  // A probe beside the second can cross another knot or round back to this one.
  return contacts.map((contact) =>
    placeContactAt(contact, second, side, undefined, placed),
  ).filter((one) => one !== null);
}
