import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassSpan } from "./IMassSpan";
import { readContactForces } from "./readContactForces";
import { takeContactCurves } from "./takeContactCurves";

/** Give a contact where it was read, with its forces at one second of a span. */
export function readContactAt(
  contact: AutoMovieKinematicsMassMovement.IContact,
  span: IMassSpan,
  at: number,
): AutoMovieKinematicsMassSupport.IContact {
  if (!contact.load && !contact.slides?.length && !contact.passes) return contact.at;
  return {
    ...contact.at,
    ...readContactForces({ ...contact.at, ...takeContactCurves(contact) }, span, at),
  };
}
