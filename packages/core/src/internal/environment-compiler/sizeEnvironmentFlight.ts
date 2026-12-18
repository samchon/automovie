import type { IAutoMovieEnvironmentSteps } from "@automovie/interface";

import { ENVIRONMENT_TOUCH } from "./ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentFlight } from "./IEnvironmentFlight";
import { admitEnvironmentNumber } from "./admitEnvironmentNumber";

/**
 * Divide a climb into equal steps and check every limit that is stated.
 *
 * Without a count it takes the fewest steps that keep the greatest riser, at
 * least two, with the rounding allowance of `planStairSizing` in
 * pascalorg/editor `d1a23f1` (`packages/core/src/systems/stair/stair-sizing.ts`,
 * MIT, Copyright (c) 2026 Pascal Group Inc.). A count outside a stated least or
 * greatest count is refused, as `createPassage` of automovie `aae68a6b2c` refused
 * stairs outside 2 to `STAIRS_STEPS`.
 *
 * @param steps What the author states.
 * @param rise Height to climb, metres; above zero.
 * @param length The run on the plan, or the going of each step, metres; above
 *   zero.
 * @param path Where the content states the steps.
 * @param report Takes the findings.
 */
export function sizeEnvironmentFlight(
  steps: IAutoMovieEnvironmentSteps,
  rise: number,
  length: { readonly run: number } | { readonly going: number },
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentFlight | null {
  const { maximumRiser, minimumRiser, maximumGoing, minimumGoing } = steps;
  const admitted: boolean[] = Object.entries({
    maximumRiser,
    minimumRiser,
    maximumGoing,
    minimumGoing,
  }).map(
    ([name, value]): boolean =>
      value === undefined ||
      admitEnvironmentNumber(
        `${path}.${name}`,
        value,
        { minimum: 0, maximum: null, unit: "m", open: "minimum" },
        report,
      ),
  );
  const { minimumCount, maximumCount } = steps;
  for (const [name, value] of Object.entries({
    count: steps.count,
    minimumCount,
    maximumCount,
  }))
    if (value !== undefined)
      admitted.push(
        admitEnvironmentNumber(
          `${path}.${name}`,
          value,
          { minimum: 1, maximum: null, unit: "", whole: true },
          report,
        ),
      );
  if (admitted.includes(false)) return null;
  if (steps.count === undefined && maximumRiser === undefined) {
    report({
      kind: "parameter",
      axis: path,
      value: steps,
      reason: "neither the number of steps nor their greatest riser is stated",
      fix: "state count, maximumRiser or both",
    });
    return null;
  }
  const count: number = steps.count ?? fewest(rise / maximumRiser!);
  if (
    (minimumCount !== undefined && count < minimumCount) ||
    (maximumCount !== undefined && count > maximumCount)
  ) {
    report({
      kind: "parameter",
      axis: steps.count === undefined ? path : `${path}.count`,
      value: count,
      reason: `a flight of ${count} steps lies outside ${minimumCount ?? 1} to ${maximumCount ?? "any number of"} steps`,
      fix: "change the number of steps, or join taller flights at a landing",
      feasible: {
        kind: "range",
        minimum: minimumCount ?? 1,
        maximum: maximumCount ?? null,
        unit: "",
        whole: true,
      },
    });
    return null;
  }
  const flight: IEnvironmentFlight = {
    count,
    riser: rise / count,
    ...("run" in length
      ? { run: length.run, going: length.run / count }
      : { run: length.going * count, going: length.going }),
  };
  let refused: boolean = false;
  for (const [name, measured, limit, sign] of [
    ["riser", flight.riser, maximumRiser, 1],
    ["riser", flight.riser, minimumRiser, -1],
    ["going", flight.going, maximumGoing, 1],
    ["going", flight.going, minimumGoing, -1],
  ] as const) {
    if (limit === undefined || (measured - limit) * sign <= ENVIRONMENT_TOUCH)
      continue;
    refused = true;
    report({
      kind: "parameter",
      axis: path,
      value: measured,
      reason: `${count} steps have a ${name} of ${measured} m, ${sign === 1 ? "above the greatest" : "below the least"} of ${limit} m`,
      fix:
        name === "riser"
          ? "change the number of steps or the climb"
          : "change the run or the number of steps",
      feasible: {
        kind: "range",
        minimum: sign === 1 ? null : limit,
        maximum: sign === 1 ? limit : null,
        unit: "m",
      },
    });
  }
  return refused ? null : flight;
}

/** The fewest whole risers, where rounding adds none to an exact quotient. */
function fewest(ratio: number): number {
  return Math.max(2, Math.ceil(ratio - Number.EPSILON * ratio));
}
