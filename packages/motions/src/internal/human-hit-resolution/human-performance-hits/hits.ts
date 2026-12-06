import type { IAutoMovieInteractionEvent } from "@automovie/interface";

import { solve as humanPerformanceHitsSolve } from "./solve";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/*
 * The hit record of a performance: every contact that strikes a person or a
 * thing, as the one shared record (`IAutoMovieInteractionEvent`) a reaction, a
 * force, a breakage or a review reads. Three producers write it:
 *
 * - Melee stops: each weapon's resolved first contact with another person
 *   (`HumanPerformanceContacts`), its velocity the incoming difference of the
 *   carried weapon over the contact scan's step, its mass the striking
 *   limb's distal long segment's from the striker's profile (the forearm or the
 *   shank; provisional, since no source on effective striking mass has been
 *   read, and Walilko, Viano and Bir 2005 measured far more for an Olympic
 *   punch), its outcome `stick`, the limb stopping on the body;
 * - Blasts: one hit per person within a blast's radius (`readHumanBlastImpulse`), with an
 *   impulse along the line from the blast to the nearest point of their
 *   colliders and no mass;
 * - Flights: each first and continuation contact (`HumanPropFlight`), with the
 *   prop's incoming velocity and mass, its outcome and outgoing velocity.
 *
 * A hit on a person names the bone it struck and the region nearest the point;
 * its normal is the struck surface's outward normal. Hits are in time order,
 * with ties sorted by event id.
 */

/**
 * Every hit of the performance in time order, or those on one subject.
 * Parameter self: The placed performance.
 * Parameter subject: The struck person or prop; every hit when absent.
 * Returns: The hits.
 */
export function hits(
  self: IHumanPerformanceState,
  subject?: string,
): readonly IAutoMovieInteractionEvent[] {
  // The hits the performance prepared, or, while the schedule is resolved,
  // those the placed performance gives now.
  const all: readonly IAutoMovieInteractionEvent[] = self.hits ?? humanPerformanceHitsSolve(self);
  return subject === undefined
    ? all
    : all.filter(
        (h: IAutoMovieInteractionEvent): boolean => h.target === subject,
      );
}
