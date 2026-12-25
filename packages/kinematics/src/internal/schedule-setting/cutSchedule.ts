import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { placeFinding } from "../finding-placing/placeFinding";
import type { IPasses } from "../leg-solving/IPasses";
import { muteStatement } from "../staging-opening/muteStatement";
import type { ICut } from "./ICut";

/**
 * Divide the time of a staging into phases.
 *
 * Statements can stand against each other only now, for example when two holders leave a gap
 * between them or when shares of a load are more than the whole. The phases are there all the
 * same and are played as they are stated. Each fault is told at the last statement in the text
 * without which it is gone.
 *
 * Only a statement that no phase can hold is left out: one whose end does not come after its
 * begin, and one that speaks of a body which is not there.
 */
export function cutSchedule(
  passes: Pick<IPasses, "cutPhases" | "tell">,
  staging: IAutoMovieResolvedStaging,
  { seconds, missed }: Pick<AutoMovieKinematicsMomentTimes.ITimes, "seconds" | "missed">,
): ICut {
  type Cut = IAutoMovieStagingResult<IAutoMovieResolvedSchedule, IAutoMovieResolvedSchedule>;
  // What asks for nothing needs no time, so it may not be told for having none.
  const without = (left: ReadonlySet<number>): IAutoMovieResolvedStaging => ({
    ...staging,
    statements: staging.statements.map((one, number) => (left.has(number)
      ? { ...muteStatement(one), to: one.from }
      : one)),
  });
  const cut = (one: IAutoMovieResolvedStaging): Cut => passes.cutPhases({
    staging: one,
    seconds,
    missed,
  });
  const errorsOf = (one: Cut): readonly IPasses.IFinding[] => (one.success
    ? []
    : one.errors);
  const whole: Cut = cut(staging);
  if (whole.success) return { staging, schedule: whole.value };

  const { time: tolerance } = staging.staging.tolerance;
  const all: readonly IPasses.IFinding[] = errorsOf(whole);
  const muted: Set<number> = new Set();
  let open: readonly IPasses.IFinding[] = all;
  for (
    const [number, { statement, from, to }] of
    [...staging.statements.entries()].reverse()
  ) {
    if (statement.type === "instant") continue;
    if (from !== to && seconds[to]! - seconds[from]! < tolerance)
      muted.add(number);
    if (open.length === 0) continue;
    const rest: readonly IPasses.IFinding[] = errorsOf(
      cut(without(new Set([number]))),
    );
    // Other phases can also say the same fault in other words. Then it has not gone.
    const gone: readonly IPasses.IFinding[] = open.filter(
      ({ reason, expected }) => rest.every((one) => one.reason !== reason) && countOf(rest, expected) < countOf(all, expected),
    );
    for (const error of gone) {
      passes.tell(placeFinding(staging, number, error));
      // The value then names the body that the statement needs and does not find.
      if (error.kind === "missing" && typeof error.value === "string")
        muted.add(number);
    }
    open = open.filter((error) => !gone.includes(error));
  }
  open.forEach((finding) => passes.tell(finding));
  if (muted.size === 0) return { staging, schedule: whole.value };
  const playable: IAutoMovieResolvedStaging = without(muted);
  return { staging: playable, schedule: cut(playable).value };
}

/** How many findings ask for the same thing. */
function countOf(
  findings: readonly IPasses.IFinding[],
  expected: IPasses.IFinding["expected"],
): number {
  return findings.filter((one) => one.expected === expected).length;
}
