import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelContact } from "./ILevelContact";
import type { ILevelNumbers } from "./ILevelNumbers";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { controlLevelNumbers } from "./controlLevelNumbers";
import { leansWithin } from "./leansWithin";
import { refuseMass } from "./refuseMass";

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
  { phase }: Pick<AutoMovieKinematicsMassMovement.IPhase, "phase">,
  { start, end }: IAutoMovieMotionInterval,
  weight: number,
): IAutoMovieStagingResult<null> {
  for (const control of controlLevelNumbers(force, rate, length)) {
    if (V.length(control) <= PRECISION * weight) continue;
    const failed: ILevelContact | undefined = contacts.find((contact) => !leansWithin(contact, control));
    if (!failed) continue;
    const { normal, friction, relation } = failed;
    const along: number = V.dot(control, normal!);
    const needed: number | null = along > 0 ? V.length(V.addScaled(control, normal!, -along)) / along : null;
    return refuseMass(MASS_MOVEMENT, "unsupported", needed, `A coefficient of friction of at most ${friction}`, `Between ${start} and ${end} s of phase ${phase} the force leans by ${needed ?? "more than a right angle"} times its part along the normal of relation ${relation}, and its friction is ${friction}. A path that is planned within the friction is not implemented yet.`, "Give the phases more time, state a rougher contact, or ask for a slower movement.");
  }
  return { success: true, value: null };
}
