import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { startParted } from "../piece-joining/startParted";

/**
 * Ids of the joints whose links had come off and were still on their way when an earlier motion ended.
 *
 * Nothing leads such a link, so it goes on by its mechanics whatever the rig says of its joint. One that
 * would go less than the tolerance in a second counts as at rest and stays where it lies.
 */
export function goingApart(
  { staging, bodies }: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">,
  body: number,
): ReadonlySet<string> {
  const { rig, start } = bodies[body]!;
  return new Set(
    startParted(start).flatMap(({ link, velocity }) => {
      const joint = rig.rig.joints?.[rig.links[link]!.joint];
      return joint !== undefined &&
        velocity !== null &&
        AutoMovieGeometryVector3.length(velocity.linear) > staging.tolerance.distance
        ? [joint.id]
        : [];
    }),
  );
}
