import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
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
  const alone: Map<number, readonly IPasses.IFinding[]> = new Map();
  /** What is told without some statements, kept for each single one. */
  const restOf = (left: readonly number[]): readonly IPasses.IFinding[] => {
    const known: readonly IPasses.IFinding[] | undefined = left.length === 1 ? alone.get(left[0]) : undefined;
    const rest: readonly IPasses.IFinding[] = known ?? errorsOf(cut(without(new Set(left))));
    if (left.length === 1) alone.set(left[0], rest);
    return rest;
  };
  /** Those of the given statements without which something is no longer told in the same words. */
  const suspectsOf = (block: readonly number[]): readonly number[] => {
    if (block.length === 0) return [];
    const said: ReadonlySet<string> = new Set(restOf(block).map(({ reason }) => reason));
    if (all.every(({ reason }) => said.has(reason))) return [];
    if (block.length === 1) return block;
    const half: number = block.length >> 1;
    return [...suspectsOf(block.slice(0, half)), ...suspectsOf(block.slice(half))];
  };
  const numbers: readonly number[] = [...staging.statements.keys()].filter(
    (number) => staging.statements[number].statement.type !== "instant",
  );
  const suspects: ReadonlySet<number> = new Set([
    ...numbers.filter((number) => isPhased(staging.statements[number])),
    ...suspectsOf(numbers.filter((number) => !isPhased(staging.statements[number]))),
  ]);

  const muted: Set<number> = new Set();
  let open: readonly IPasses.IFinding[] = all;
  for (const number of [...numbers].reverse()) {
    const { from, to } = staging.statements[number];
    if (from !== to && seconds[to]! - seconds[from]! < tolerance)
      muted.add(number);
    if (open.length === 0 || !suspects.has(number)) continue;
    const rest: readonly IPasses.IFinding[] = restOf([number]);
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

/**
 * Whether the phases hang on a statement.
 *
 * Without any other one the phases stay, so a fault that is still told without several of those is
 * told without each of them.
 */
function isPhased({ statement: { type } }: IAutoMovieResolvedStatement): boolean {
  return type === "relation" || type === "influence" || type === "release";
}

/** How many findings ask for the same thing. */
function countOf(
  findings: readonly IPasses.IFinding[],
  expected: IPasses.IFinding["expected"],
): number {
  return findings.filter((one) => one.expected === expected).length;
}
