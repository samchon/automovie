import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassSpan } from "./IMassSpan";
import { readContactForces } from "./readContactForces";
import { takeContactCurves } from "./takeContactCurves";

/** Give a contact where it was read, with its forces at one second of a span. */
export function readContactAt(
  contact: AutoMovieKinematicsMassMovement.IContact,
  span: Pick<IMassSpan, "begin" | "end">,
  at: number,
): AutoMovieKinematicsMassSupport.IContact {
  return {
    ...contact.at,
    ...readContactForces({ ...contact.at, ...takeContactCurves(contact) }, span, at),
  };
}
