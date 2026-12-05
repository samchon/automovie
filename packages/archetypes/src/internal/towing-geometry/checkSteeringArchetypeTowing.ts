import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import type { IArchetypeTowingFront } from "./IArchetypeTowingFront";

/**
 * Refuse a front axle whose required steering exceeds its lock.
 */
export function checkSteeringArchetypeTowing<Id extends string, D extends string>(
  trailer: AutoMovieArchetype<Id, D>,
  front: IArchetypeTowingFront<Id> | null,
  heading: IAutoMovieIntegrateMotionTrajectory.ITrajectory,
): void {
  // A front axle turned past its lock at any knot refuses the trajectory, naming the most it needed.
  if (front !== null) {
    const lock: number = trailer.affordance(front.turn).travel ?? 0;
    let most: number = 0;
    for (let k: number = 0; k < heading.knots; k++) {
      const x: readonly number[] = heading.at(
        Math.min(heading.start + k * heading.h, heading.end),
      ).x;
      most = Math.max(
        most,
        Math.abs((x[0]! - x[1]!) / AutoMovieArchetypeUnits.DEGREE),
      );
    }
    if (most > lock)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: trailer.archetype,
        axis: "front",
        value: most,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: lock,
          unit: "degrees",
        },
        reason: `the leader's path turns the front axle ${most} degrees, past its ${lock} degree lock`,
        fix: "lead the trailer on wider turns",
      });
  }
}
