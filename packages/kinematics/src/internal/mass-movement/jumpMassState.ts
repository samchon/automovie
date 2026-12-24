import type { ILevelPhase } from "./ILevelPhase";
import type { IMassJump } from "./IMassJump";

/**
 * Tell how masses that join and pushes change the motion of the common centre.
 *
 * Place and momentum of all together stay as they were, and pushes add their velocity.
 * The force of everything that bore them before is also the same right after, so the
 * accelerations are averaged by mass too.
 */
export function jumpMassState(
  { joins, pushed, kept, source: { mass } }: ILevelPhase,
  axis: "x" | "y" | "z",
): IMassJump {
  return {
    kept,
    place: joins.reduce(
      (sum, join) => sum + (join.mass * join.centre[axis]) / mass,
      0,
    ),
    speed: joins.reduce(
      (sum, join) => sum + (join.mass * join.velocity[axis]) / mass,
      pushed[axis],
    ),
    acceleration: joins.reduce(
      (sum, join) => sum + (join.mass * join.acceleration[axis]) / mass,
      0,
    ),
  };
}
