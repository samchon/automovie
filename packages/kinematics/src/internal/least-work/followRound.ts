import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { prepareRolling } from "../surface-rolling/prepareRolling";
import { seePair } from "../surface-rolling/seePair";

/**
 * Follow the round side of a relation through a movement as it is, or give `null` when a
 * statement asks for no slip of a round surface.
 *
 * What it gives at a second is `null` where the surfaces do not touch, and a sentence where
 * the movement leaves something open.
 */
export function followRound(
  { staging, schedule: { seconds }, pieces }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "pieces">,
  number: number,
): ((
  second: number,
  side: AutoMovieCompilerSide,
) => AutoMovieKinematicsStatementMeasuring.IRolled | string | null) | null {
  const { statement, frames, from, to, moments } = staging.statements[number]!;
  if (statement.type !== "relation" || statement.meet !== "surfaces")
    return null;
  if (statement.hold?.x?.type === "open" && statement.hold.z?.type === "open")
    return null;
  const pair = seePair(staging, frames[0]!, frames[1]!);
  // Why two surfaces cannot be compared is told where the statement is read.
  if (pair === null || typeof pair === "string") return null;
  const begin: number = seconds[from]!;
  const end: number = Math.max(
    begin,
    Math.min(
      seconds[to]!,
      Math.max(...pieces.map(({ interval }): number => interval.end)),
    ),
  );
  const read = prepareRolling(
    staging, pieces, pair, { start: begin, end },
    statement.tolerance?.distance ?? staging.staging.tolerance.distance,
  );
  // Before the begin nothing has slipped, and what comes after the known movement is not known.
  const kept: readonly AutoMovieKinematicsStatementMeasuring.ISlipped[] = typeof read === "string"
    ? []
    : [...new Set(moments)].flatMap((moment: number) => {
        const at: number = Math.max(
          begin,
          Math.min(seconds[moment]!, seconds[to]!),
        );
        const there = at > end ? null : read(at, at <= begin ? "right" : "left");
        return there === null || typeof there === "string"
          ? []
          : [{ moment, slip: there.slip }];
      });
  return (second, side) => {
    if (second < begin || second > end) return null;
    const seen = typeof read === "string" ? read : read(second, side);
    return typeof seen === "string"
      ? seen
      : { statement: number, at: seen.at, slip: seen.slip, kept };
  };
}
