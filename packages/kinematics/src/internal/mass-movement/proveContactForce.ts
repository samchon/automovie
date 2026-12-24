import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";

import type { ILevelContact } from "./ILevelContact";
import type { ILevelNumbers } from "./ILevelNumbers";
import { controlLevelNumbers } from "./controlLevelNumbers";
import { leansWithin } from "./leansWithin";

/** Precision of a force that comes from a solved movement, as a part of the weight. */
const PRECISION: number = 1e-7;

/**
 * Show that contacts can give a force that changes over time by pushing in its direction.
 *
 * The force stays in the hull of four vectors, and what a contact can give is a convex
 * cone. So when all four are in the cones of all contacts, every second is, and forces of
 * one direction bear the bodies. Else the contacts might still bear them by pushing
 * against each other or along another path, which is not searched here.
 *
 * @param weight Size of the forces, newtons.
 */
export function proveContactForce(
  force: ILevelNumbers,
  rate: number,
  length: number,
  contacts: readonly ILevelContact[],
  weight: number,
): boolean {
  return controlLevelNumbers(force, rate, length).every((control) =>
    V.length(control) <= PRECISION * weight || contacts.every((contact) => leansWithin(contact, control)));
}
