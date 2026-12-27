import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedSurface,
} from "@automovie/interface";

import type { ReportFinding } from "./ReportFinding";
import { spanOf } from "./spanOf";

/**
 * Write the waves of each declared fluid with the link that carries them.
 *
 * Only a link has a part that can show them. Waves over the world or over a frame that is
 * derived are told and left out here, and what floats on them moves all the same.
 *
 * @param end Second at which the motion ends.
 */
export function writeSurfaces(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  end: number,
  report: ReportFinding,
): readonly IAutoMovieStagedSurface[] {
  const gravity: number = AutoMovieGeometryVector3.length(
    staging.staging.gravity,
  );
  return staging.statements.flatMap(
    (
      { statement, address, from, to, cuts, frames },
      number,
    ): readonly IAutoMovieStagedSurface[] => {
      if (statement.type !== "influence" || statement.law.type !== "fluid")
        return [];
      const { waves } = statement.law;
      const interval: IAutoMovieMotionInterval | null = spanOf(schedule, from, to, cuts, end);
      if (waves === undefined || interval === null) return [];
      const frame: IAutoMovieResolvedFrame = frames[0]!;
      if (frame.type === "fixed" && frame.body >= 0)
        return [{ statement: address, interval, body: frame.body, link: frame.link, place: frame.transform, waves, gravity }];
      report({
        kind: "uncalculated", severity: "warning", segments: ["statements", number, "law", "surface"],
        value: frame.type === "fixed" ? "world" : frame.type, expected: "A site or a link of a body",
        reason: "No part carries the surface of this fluid, so its waves are not drawn. They still bear and push the bodies.",
        fix: "Name a site of the body whose part shows the water.",
      });
      return [];
    },
  );
}
