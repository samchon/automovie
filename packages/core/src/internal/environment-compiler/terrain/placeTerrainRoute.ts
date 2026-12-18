import type {
  IAutoMovieEnvironmentPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { ITerrainPathRun } from "./ITerrainPathRun";
import type { ITerrainRoute } from "./ITerrainRoute";
import { layTerrainPath } from "./layTerrainPath";
import { readTerrainMargin } from "./readTerrainMargin";
import { traceTerrainPath } from "./traceTerrainPath";

/**
 * Lay a path through its points, or report every leg that cannot be walked.
 *
 * A leg must keep some length between the level landings at its bends, climb no
 * more than its stated limit, and less than the cut and the fill beside it, which
 * would otherwise never leave it.
 *
 * @param source What the author states.
 * @param points Its points in the world.
 * @param report Takes the findings.
 */
export function placeTerrainRoute(
  source: IAutoMovieEnvironmentPath,
  points: readonly IAutoMovieVector3[],
  report: (finding: IEnvironmentFinding) => void,
): ITerrainRoute | null {
  const { id, width, grade, maximumSlope } = source;
  const run: ITerrainPathRun = traceTerrainPath(points);
  const half: number = width / 2 + readTerrainMargin(grade, width / 2);
  let admitted: boolean = true;
  const refuse = (
    leg: number,
    value: number,
    reason: string,
    fix: string,
  ): void => {
    admitted = false;
    report({
      kind: "site",
      axis: `paths.${id}.points.${leg + 1}`,
      value,
      reason: `between points ${leg} and ${leg + 1} path "${id}" ${reason}`,
      fix,
    });
  };
  run.lengths.forEach((length: number, leg: number): void => {
    if (length === 0)
      refuse(
        leg,
        length,
        "stands still",
        "state neighbouring points at different places of the plan",
      );
  });
  if (!admitted) return null;
  run.lengths.forEach((length: number, leg: number): void => {
    const landings: number =
      half * (Math.abs(run.turns[leg]!) + Math.abs(run.turns[leg + 1]!));
    const rest: number = length - landings;
    if (!(rest > 0))
      return refuse(
        leg,
        landings,
        `needs ${landings} m for the level landings of its bends and is ${length} m long`,
        "move the points apart, turn in several smaller bends, or narrow the path or its margin",
      );
    const slope: number = (points[leg + 1]!.y - points[leg]!.y) / rest;
    for (const [limit, name] of [
      [maximumSlope ?? Infinity, "its maximumSlope"],
      [grade.cut, "its cut"],
      [grade.fill, "its fill"],
    ] as const)
      if (
        name === "its maximumSlope"
          ? Math.abs(slope) > limit
          : Math.abs(slope) >= limit
      )
        refuse(
          leg,
          slope,
          `climbs ${slope} m for each metre, and ${name} is ${limit}`,
          "lengthen the way, change the heights, or state another limit",
        );
  });
  return admitted
    ? {
        source,
        run,
        beds: layTerrainPath(run, half),
        faces: layTerrainPath(run, width / 2),
      }
    : null;
}
