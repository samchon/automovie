import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import { looseLinks } from "./looseLinks";
import { stagingFinding } from "./stagingFinding";
import { startParted } from "./startParted";

/**
 * Name the links that were on their way when an earlier motion ended, and that nothing moves on.
 *
 * A link goes on by itself where its rig has its joint among the loose ones. Another one, which only a
 * change of the earlier staging had released, stops where it was left. One that would go less than the
 * tolerance in a second counts as at rest.
 */
export function tellStopped(
  { staging, bodies }: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">,
): readonly IPasses.IFinding[] {
  return bodies.flatMap(({ id, rig, start }, body) => {
    const loose: readonly number[] = looseLinks(rig);
    return startParted(start)
      .filter(
        ({ link, velocity }) =>
          !loose.includes(link) &&
          velocity !== null &&
          AutoMovieGeometryVector3.length(velocity.linear) >
            staging.tolerance.distance,
      )
      .map(({ link }) =>
        stagingFinding({
          kind: "uncalculated",
          severity: "warning",
          segments: ["bodies", body],
          value: rig.rig.links[link]?.id ?? link,
          expected: "A link that has come to rest, or one whose joint is loose in its rig",
          reason: `A link of ${id} that came off was still on its way when the earlier motion ended. Its joint is not loose in the rig, so it stays where it was then.`,
          fix: "End the earlier staging when it has come to rest, or name its joint among the loose parts of the rig.",
        }),
      );
  });
}
