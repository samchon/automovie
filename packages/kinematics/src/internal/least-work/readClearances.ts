import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import { fillCells } from "./fillCells";
import { limitOf } from "./limitOf";
import { statementInterval } from "./statementInterval";
import { wayToLink } from "./wayToLink";

/**
 * Sort what is known of the distances: kept wherever they were read, too small, or not
 * tested.
 *
 * A statement that asks for a distance and the shared one count as untested when no pair
 * was tested for them.
 */
export function readClearances(
  { staging, schedule, clearances, interval }: AutoMovieKinematicsBaseChecking.IProps,
): IFindings {
  const violations: IFinding[] = [];
  const holds: AutoMovieKinematicsBaseChecking.IHold[] = [];
  const untested: AutoMovieKinematicsBaseChecking.IUntested[] = [];
  const near: number = staging.staging.clearance?.tolerance ??
    staging.staging.tolerance.distance;
  for (const pair of clearances) {
    const time: IAutoMovieMotionInterval = {
      start: Math.max(pair.interval.start, interval.start),
      end: Math.min(pair.interval.end, interval.end),
    };
    if (time.start > time.end) continue;
    const of: IAutoMovieStagingOpponent = opponentOf(pair);
    if (pair.answer === "clear")
      holds.push({ of, interval: time, by: "samples" });
    else if (pair.answer === "untested")
      untested.push({ of, interval: time, missing: pair.missing ?? "The distance was not read." });
    else {
      const value: number = Math.min((pair.least ?? pair.gap) - pair.gap, 0);
      const weight: number = Math.abs(value) / near;
      violations.push({
        of,
        statement: pair.statement,
        bodies: Int32Array.from([...new Set([pair.a.body, pair.b.body])].filter((
          body: number,
        ): boolean => body >= 0).sort((
          a,
          b,
        ) => a - b)),
        interval: time,
        worst: Math.min(Math.max(pair.worst ?? (time.start + time.end) / 2, time.start), time.end),
        remains: { value, unit: "m" },
        weight,
        // One number is known of each pair and time, and it bounds all of them.
        cells: fillCells(time, (): number => weight),
        reads: [pair.a, pair.b].flatMap(({ body, link }) => (body < 0 ? [] : [wayToLink(staging, body, link)])),
      });
    }
  }

  const asked: ReadonlySet<number> = new Set(
    clearances.map(({ statement }): number => statement),
  );
  for (const [number, one] of staging.statements.entries()) {
    if (
      one.statement.type !== "meeting" ||
      one.statement.law.type !== "clear" ||
      asked.has(number)
    )
      continue;
    const time: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    if (time !== null)
      untested.push({ of: { type: "statement", statement: one.address }, interval: time, missing: "No distance between its solids was read." });
  }
  return { violations, holds, untested };

  /** The shared distance is a limit of the staging, named at the first body of the pair. */
  function opponentOf(
    { statement, a, b, gap }: IAutoMovieResolvedClearance,
  ): IAutoMovieStagingOpponent {
    if (statement >= 0)
      return { type: "statement", statement: staging.statements[statement]!.address };
    const { body, link } = a.body >= 0 ? a : b;
    const { id, rig } = staging.bodies[body]!;
    return limitOf(id, rig.links[link]!.id, "clearance", gap, "m");
  }
}
