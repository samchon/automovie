import type { IAutoMovieEnvironmentLift } from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { describeEnvironmentId } from "../describeEnvironmentId";

/** Check the names and stated heights of a lift's stops, and where it rests. */
export function admitLiftStops(
  { stops, rest }: IAutoMovieEnvironmentLift,
  report: (finding: IEnvironmentFinding) => void,
): void {
  if (stops.length < 2)
    report({
      kind: "parameter",
      axis: "stops",
      value: stops.length,
      reason: "a lift stops at two floors or more",
      fix: "state another stop",
    });
  const names: Set<string> = new Set(["car"]);
  for (const { id, at } of stops) {
    const bad: string | null = names.has(id)
      ? id === "car"
        ? 'the name "car" is the car\'s'
        : `the lift already has a stop "${id}"`
      : describeEnvironmentId(id);
    names.add(id);
    if (bad !== null)
      report({
        kind: "parameter",
        axis: `stops.${id}`,
        value: id,
        reason: bad,
        fix: "give each stop a name of its own without a slash",
      });
    if (at.type === "local")
      admitEnvironmentNumber(
        `stops.${id}.at.height`,
        at.height,
        { minimum: null, maximum: null, unit: "m" },
        report,
      );
  }
  if (!stops.some(({ id }): boolean => id === rest.stop))
    report({
      kind: "parameter",
      axis: "rest.stop",
      value: rest.stop,
      reason: `the lift has no stop "${rest.stop}"`,
      fix: "name the stop at which the car stands",
      feasible: {
        kind: "alternatives",
        values: stops.map(({ id }): string => id),
      },
    });
}
