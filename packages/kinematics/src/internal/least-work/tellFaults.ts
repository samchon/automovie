import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";

/** Tell over a time where a requirement is missed, where it holds and what could not be tested. */
export function tellFaults(
  { of, statement, bodies, reads }: Pick<IRequirement, "of" | "statement" | "bodies" | "reads">,
  window: IAutoMovieMotionInterval,
  { faults, elsewhere = [], missing, sampled }: IFaults,
): IFindings {
  const by = sampled ? "samples" : "proof";
  const violations: readonly IFinding[] = faults.map(
    (fault): IFinding => ({
      of,
      statement,
      bodies: Int32Array.from(bodies),
      ...fault,
      reads,
    }),
  );
  if (missing !== null)
    return { violations, holds: [], untested: [{ of, interval: window, missing }] };
  const holds: AutoMovieKinematicsBaseChecking.IHold[] = [];
  let from: number = window.start;
  const broken: readonly IAutoMovieMotionInterval[] = [...faults.map((
    one,
  ): IAutoMovieMotionInterval => one.interval), ...elsewhere]
    .sort((a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): number => a.start - b.start);
  for (const { start, end } of broken) {
    if (start > from)
      holds.push({ of, interval: { start: from, end: start }, by });
    from = Math.max(from, end);
  }
  if (from < window.end || broken.length === 0)
    holds.push({ of, interval: { start: from, end: window.end }, by });
  return { violations, holds, untested: [] };
}
