import type {
  IAutoMovieJudgement,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import {
  AutoMovieKinematicsConditionJudging,
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
  type AutoMovieKinematicsTieCarrying,
} from "@automovie/kinematics";

/**
 * Find where each lock that holds only while something is true changes next in the finished movement.
 *
 * A lock does not hold before its condition is met. What it holds can itself be what the condition
 * reads. Then it lets go at once, holds again at once, and so on without end. So one that changes two
 * times in a row within the tolerance of time holds from there on, and that is told.
 *
 * @param props Those of `nextDecision`.
 */
export function nextLocks({ staging, timed, motion, leg, finished }: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule"> & Partial<Pick<AutoMovieKinematicsStepPlaying.ITimed, "tracks">>;
  readonly motion: () => IAutoMovieStagedMotion | null;
  readonly leg: Pick<AutoMovieKinematicsStepPlaying.ILeg, "second" | "locks">;
  readonly finished: Float64Array;
}): INextLocks {
  const { seconds } = timed.schedule;
  const tolerance: number = staging.staging.tolerance.time;
  const changes: AutoMovieKinematicsTieCarrying.ILockChange[] = [];
  const findings: { readonly finding: AutoMovieKinematicsStepPlaying.IFinding; readonly second: number }[] = [];
  for (const resolved of timed.staging.statements) {
    const { statement, from, to, address } = resolved;
    if (
      statement.type !== "lock" ||
      statement.while === undefined ||
      from === -1
    )
      continue;
    const lock: string = AutoMovieKinematicsStagingNaming.nameAddress(address);
    const own: readonly AutoMovieKinematicsTieCarrying.ILockChange[] = leg.locks.filter(
      (one) => one.lock === lock,
    );
    const last: AutoMovieKinematicsTieCarrying.ILockChange | undefined = own.at(-1);
    if (last?.stays) continue;
    const holds: boolean = last?.holds ?? false;
    const start: number = Math.max(leg.second, seconds[0]!, seconds[from]!);
    const end: number = Math.min(
      seconds[to]!,
      ...AutoMovieKinematicsStagingNaming.bodiesOfStatement(timed.staging.statements, resolved).map((body) => finished[body]!),
    );
    if (!(start < end)) continue;
    const measured: IAutoMovieStagedMotion | null = motion();
    if (measured === null) continue;
    const asked: IAutoMovieResolvedStatement = holds
      ? {
          ...resolved,
          statement: {
            ...statement,
            while: { type: "not", of: statement.while },
          },
        }
      : resolved;
    const { first, windows }: IAutoMovieJudgement = AutoMovieKinematicsConditionJudging.judge(
      {
        staging: timed.staging,
        schedule: timed.schedule,
        motion: measured,
        tracks: timed.tracks ?? [],
        statement: asked,
        interval: { start, end },
        side: "right",
        first: true,
      },
    ).value;

    const place: readonly (string | number)[] = [
      ...AutoMovieKinematicsFindingPlacing.locateStatement(staging.staging.statements, address),
      "while",
    ];
    const name: string = address.path.join("/");
    const open: IAutoMovieJudgement.IWindow | undefined = windows.find(
      ({ interval, outcome }) => interval.start < (first ?? Infinity) && (outcome.type === "undecided" || outcome.type === "untested"),
    );
    if (open !== undefined)
      findings.push({
        second: open.interval.start,
        finding: AutoMovieKinematicsFindingPlacing.write({
          kind: "undecided",
          segments: place,
          value: [open.interval.start, open.interval.end],
          expected: "A condition of which it can be told whether it is met",
          reason: `From ${open.interval.start} to ${open.interval.end} s nobody can tell whether the condition of "${name}" is met. It ${holds ? "holds on" : "does not hold"} there.`,
          fix: "State what the measure lacks there.",
        }),
      });
    if (first === null) continue;
    const isShort = (
      change: AutoMovieKinematicsTieCarrying.ILockChange | undefined,
      second: number,
    ): boolean => change !== undefined &&
      second - change.second <= tolerance;
    const stays: boolean = isShort(last, first) &&
      isShort(own.at(-2), last!.second);
    changes.push({ lock, second: first, holds: stays || !holds, stays });
    if (stays)
      findings.push({
        second: first,
        finding: AutoMovieKinematicsFindingPlacing.write({
          kind: "undecided",
          segments: place,
          value: [own.at(-2)!.second, first],
          expected: "A condition that the lock itself does not end",
          reason: `"${name}" begins and ceases to hold again and again at ${own.at(-2)!.second} s and at ${first} s, because it changes what its condition reads. It holds from there on.`,
          fix: "Let the condition read something that the lock does not move, or state the seconds of the lock.",
        }),
      });
  }
  return { changes, findings };
}

/** The next change of each lock with a condition. */
interface INextLocks {
  readonly changes: readonly AutoMovieKinematicsTieCarrying.ILockChange[];

  /** What nobody can tell of them, each with the second from which on that matters. */
  readonly findings: readonly { readonly finding: AutoMovieKinematicsStepPlaying.IFinding; readonly second: number }[];
}
