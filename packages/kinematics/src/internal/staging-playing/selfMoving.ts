import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { releasedMembers } from "../joint-keeping/releasedMembers";
import type { ITimed } from "../leg-solving/ITimed";
import { freeSpans } from "../root-carrying/freeSpans";

/**
 * List the bodies with solids that follow their own mechanics at some second, whole or behind a
 * released joint.
 *
 * Which bodies these are hangs on the holders and the clock, so a trace before the seconds are set
 * cannot know them. The list is empty when a demand already reads every body with solids.
 */
export function selfMoving(
  timed: ITimed,
  demand?: Pick<AutoMovieKinematicsMotionDemand.IDemand, "unknowns">,
): ReadonlySet<number> {
  // A root alone says nothing about a solid behind a masked joint.
  const complete = new Set<number>();
  for (const { unknown: { body, root, coordinates }, from, to } of demand?.unknowns ?? []) {
    const life = timed.staging.bodies[body]!;
    if (root && from === life.from && to === life.to && coordinates.length === life.rig.coordinates.length)
      complete.add(body);
  }
  const solid: readonly boolean[] = timed.staging.bodies.map(({ rig }) =>
    rig.rig.links.some(({ solids }) => solids.length > 0));
  if (solid.every((has, body) => !has || complete.has(body))) return new Set();
  return new Set(
    [...freeSpans(timed), ...releasedMembers(timed)].flatMap(({ part: { body } }) =>
      (solid[body] ? [body] : [])),
  );
}
