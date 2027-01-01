import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { locateStatement } from "../finding-placing/locateStatement";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { ITimed } from "./ITimed";

/** Report passing gaps without a continuous proof only for the retained movement of this leg. */
export function tellUnprovedContacts(
  { staging, passes }: Pick<ITimed, "staging" | "passes">,
  requirements: readonly AutoMovieKinematicsBaseChecking.IAnswer[],
  until: number,
): void {
  for (const { asked, parts } of requirements) {
    if (asked?.statement === undefined || !parts) continue;
    const { address } = staging.statements[asked.statement]!;
    let segments: ReturnType<typeof locateStatement> | undefined;
    let pending: [start: number, end: number] | undefined;
    const report = (interval: readonly [number, number]): void => {
      const [start, end] = interval;
      segments ??= locateStatement(staging.staging.statements, address);
      passes.tell(stagingFinding({
        kind: "undecided",
        severity: "warning",
        segments,
        value: interval,
        expected: "The contact stays within tolerance throughout the interval",
        reason: `The contact passed the sampled checks from ${start} to ${end} s. Its motion between readings could not be bounded within tolerance.`,
        fix: "Check the relative motion of the two frames over this interval.",
      }), start);
    };
    for (const part of parts) {
      if (part.start >= until) break;
      if (!part.unproved) continue;
      for (const gap of part.unproved) {
        if (gap.start >= until) break;
        const end = Math.min(until, gap.end);
        if (pending && pending[1] === gap.start) pending[1] = end;
        else {
          if (pending) report(pending);
          pending = [gap.start, end];
        }
      }
    }
    if (pending) report(pending);
  }
}
