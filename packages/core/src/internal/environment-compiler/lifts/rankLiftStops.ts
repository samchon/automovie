import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { ILiftLevel } from "./ILiftLevel";
import type { ILiftStop } from "./ILiftStop";

/**
 * Order a lift's stops from the lowest up, each clear of the doors below it.
 *
 * @param stops The stops.
 * @param level Gives the least distance between two.
 * @param report Takes the finding on each pair that is closer.
 * @returns The stops, or `null` after a finding.
 */
export function rankLiftStops(
  stops: readonly ILiftStop[],
  { spacing, doors }: ILiftLevel,
  report: (finding: IEnvironmentFinding) => void,
): readonly ILiftStop[] | null {
  const ranked: ILiftStop[] = [...stops].sort(
    (left, right): number => left.height - right.height,
  );
  let clear: boolean = true;
  for (const [at, { id, height }] of ranked.slice(1).entries()) {
    const below: ILiftStop = ranked[at]!;
    const rise: number = height - below.height;
    // Two holes part the wall between them, so the same height is too close.
    if (rise >= spacing - ENVIRONMENT_TOUCH && rise > doors.height) continue;
    clear = false;
    report({
      kind: "parameter",
      axis: `stops.${id}.at`,
      value: rise,
      reason: `it lies ${rise} m above "${below.id}", whose doors and the landing over them take ${spacing} m`,
      fix: "state stops farther apart or lower doors",
      feasible: {
        kind: "range",
        minimum: spacing,
        maximum: null,
        unit: "m",
        ...(spacing > doors.height ? {} : { open: "minimum" }),
      },
    });
  }
  return clear ? ranked : null;
}
