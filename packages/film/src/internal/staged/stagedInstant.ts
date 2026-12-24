import type {
  IAutoMovieShotMoment,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import { addressText } from "./addressText";
import { samePath } from "./samePath";

/**
 * The second of a moment that a staging declares, without its offset.
 *
 * A negative pass counts back from the last pass that stands under the passes
 * before it, so -1 is the last one of the enclosing cycle.
 *
 * @param report Tells why an instant was not reached. Null when none is at hand.
 */
export function stagedInstant(
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events">,
  report: Pick<IAutoMovieStagingReport, "statements"> | null,
  moment: Pick<IAutoMovieShotMoment, "path" | "passes" | "side">,
): IFilmResult<number> {
  const listed: readonly { readonly statement: IAutoMovieStagingAddress; readonly second: number | null }[] =
    moment.side === "at"
      ? motion.instants
      : motion.events.filter(({ kind }): boolean => kind === moment.side);
  const named: typeof listed = listed.filter(({ statement }): boolean =>
    samePath(statement.path, moment.path),
  );
  let found: typeof listed = named.filter(
    ({ statement }): boolean => statement.passes.length === moment.passes.length,
  );
  for (const [level, pass] of moment.passes.entries()) {
    const wanted: number = pass < 0
      ? Math.max(...found.map(({ statement }): number => statement.passes[level]!)) + 1 + pass
      : pass;
    found =
      found.filter(({ statement }): boolean => statement.passes[level] === wanted);
  }
  const [first] = found;
  if (!first) {
    const last: string = moment.path[moment.path.length - 1]!;
    const near: typeof listed = named.length
      ? named
      : listed.filter(
          ({ statement }): boolean => statement.path[statement.path.length - 1] === last,
        );
    return refuse(
      "film.bind",
      "edit",
      [],
      addressText(moment),
      "The address of one declared moment",
      near.length
        ? `The motion has no such moment. It has ${near.map(({ statement }): string => addressText(statement)).join(", ")}.`
        : "The motion has no moment with this name.",
      "Name the ids from outside to inside, and one pass for each enclosing cycle.",
    );
  }
  if (first.second !== null) return { success: true, value: first.second };
  const missed: string[] = (report?.statements ?? [])
    .filter(({ statement }): boolean => addressText(statement) === addressText(first.statement))
    .flatMap(({ answers }): string[] => answers.map(({ outcome }): string => outcome.type))
    .filter((type): boolean => type !== "met");
  return refuse("film.bind", "edit", [], addressText(first.statement), "A moment that the motion reaches",
    `This instant was not reached: its event never came, or the motion ends before it.${
      missed.length ? ` Its statement was answered with ${missed.join(", ")}.` : ""}`,
    "Correct the staging, or bind the shot to a moment that is reached.");
}
