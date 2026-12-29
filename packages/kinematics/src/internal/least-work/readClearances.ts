import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
  IAutoMovieStagingOpponent,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { solidSlack } from "../staging-reporting/solidSlack";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import { fillCells } from "./fillCells";
import { limitOf } from "./limitOf";
import { missingClearances } from "./missingClearances";
import { statementInterval } from "./statementInterval";
import { wayToLink } from "./wayToLink";

/**
 * Tell which distances were too small and which were not tested.
 *
 * Each pair needs a reading in the time for which its law is in force.
 */
export function readClearances(
  props: AutoMovieKinematicsBaseChecking.IProps,
  separated?: Set<number>,
): IFindings {
  const { staging, schedule, clearances, interval } = props;
  const violations: IFinding[] = [];
  const untested: AutoMovieKinematicsBaseChecking.IUntested[] = [];
  const near: number = staging.staging.clearance?.tolerance ??
    staging.staging.tolerance.distance;
  for (const pair of clearances) {
    const time: IAutoMovieMotionInterval = {
      start: Math.max(pair.interval.start, interval.start),
      end: Math.min(pair.interval.end, interval.end),
    };
    if (time.start > time.end) continue;
    if (pair.answer === "clear") continue;
    const of: IAutoMovieStagingOpponent = opponentOf(pair);
    if (pair.answer === "untested")
      untested.push({ of, interval: time, missing: pair.missing ?? "The distance was not read." });
    else if (
      pair.worst !== null &&
      (pair.worst < time.start ||
      pair.worst > time.end)
    )
      untested.push({ of, interval: time, missing: "The least distance was read outside the requested time." });
    else {
      const value: number = Math.min((pair.least ?? pair.gap) - pair.gap, 0);
      const statement = staging.statements[pair.statement]?.statement;
      const slack = statement?.type === "meeting" &&
        (statement.law.type === "solid" || statement.law.type === "stick")
        ? solidSlack(near)
        : near;
      const weight: number = Math.abs(value) / slack;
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
        worst: pair.worst ?? (time.start + time.end) / 2,
        remains: { value, unit: "m" },
        weight,
        // One number is known of each pair and time, and it bounds all of them.
        cells: fillCells(time, (): number => weight),
        reads: [pair.a, pair.b].flatMap(({ body, link }) => (body < 0 ? [] : [wayToLink(staging, body, link)])),
      });
    }
  }

  missingClearances(props, (pair, interval) => {
    untested.push({
      of: opponentOf(pair),
      interval,
      missing: "No distance between its solids was read.",
    });
  }, separated);
  if (!staging.staging.clearance) for (const one of staging.statements) {
    const { statement } = one;
    if (
      statement.type !== "meeting" ||
      statement.law.type !== "clear" ||
      statement.law.margin !== undefined
    )
      continue;
    const time = statementInterval(one, schedule);
    if (!time) continue;
    const start = Math.max(time.start, interval.start);
    const end = Math.min(time.end, interval.end);
    if (start <= end)
      untested.push({ of: { type: "statement", statement: one.address }, interval: { start, end }, missing: "No clearance margin was given." });
  }
  return { violations, untested };

  /** The shared distance is a limit of the staging, named at the first body of the pair. */
  function opponentOf(
    { statement, a, b, gap }: Pick<IAutoMovieResolvedClearance, "statement" | "a" | "b" | "gap">,
  ): IAutoMovieStagingOpponent {
    if (statement >= 0)
      return { type: "statement", statement: staging.statements[statement]!.address };
    const { body, link } = a.body >= 0 ? a : b;
    const { id, rig } = staging.bodies[body]!;
    return limitOf(id, rig.links[link]!.id, "clearance", gap, "m");
  }
}
