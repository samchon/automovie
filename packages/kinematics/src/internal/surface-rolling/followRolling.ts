import type {
  AutoMovieCompilerSide,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IRollingPair } from "./IRollingPair";
import { prepareRolling } from "./prepareRolling";
import { seePair } from "./seePair";

/** Follow the round side of a relation over the other one, and give where it is at some seconds, as far as the movement is known. */
export function followRolling(
  { staging, seconds, pieces, statement, at, side }: AutoMovieKinematicsSurfaceRolling.IProps,
): IAutoMovieStagingResult<Places, Places | null> {
  const refuse = (
    kind: "conflict" | "missing" | "range" | "unsupported",
    expected: string,
    reason: string,
    fix: string,
  ) =>
    refuseWay(
      "AutoMovieKinematicsSurfaceRolling.follow",
      { kind, value: null, expected, reason, fix },
      ["statements", statement],
    );
  const findings: StagedFinding[] = [];
  const { statement: declared, frames, from, to } = staging.statements[statement]!;
  if (declared.type !== "relation" || declared.meet !== "surfaces")
    return refuse("conflict", "A relation between surfaces", "Only surfaces that meet roll over each other.", "Ask it for a relation whose surfaces meet.");
  const pair: IRollingPair | string | null = seePair(
    staging,
    frames[0]!,
    frames[1]!,
  );
  if (pair === null)
    return refuse("conflict", "A round surface on one side", "Both surfaces are flat, and none of them can roll.", "Ask it for a relation with a round side.");
  if (typeof pair === "string")
    return refuse("unsupported", "Two surfaces on links, one of which can roll", pair, "Name sites on links on both sides.");

  const [begin, end]: readonly [number, number] = [
    seconds[from]!,
    seconds[to]!,
  ];
  const outside: number | undefined = Array.from(at).find(
    (second: number): boolean => !(second >= begin && second <= end),
  );
  if (outside !== undefined)
    findings.push(...refuse("range", "Seconds within the relation", `The surfaces touch from ${begin} s to ${end} s, and ${outside} s lies outside. The nearest second at which they touch is read.`, "Ask it for seconds at which the relation holds.").errors);
  const times: readonly number[] = Array.from(at, (second: number): number =>
    Math.min(Math.max(second, begin), end),
  );
  // The share of the error is that of the whole relation, so that no answer depends on the other seconds.
  const whole: number = Math.min(end, Math.max(...pieces.map((
    { interval },
  ): number => interval.end))) -
    begin;
  const read = prepareRolling(
    staging,
    pieces,
    pair,
    { start: begin, end: Math.max(begin, ...times) },
    whole,
  );
  const places: Places = times.map((
    second: number,
  ): AutoMovieKinematicsStatementMeasuring.IRolled | null => {
    // Nothing lies before the begin of the touch, and nothing behind its end.
    const facing: AutoMovieCompilerSide = second <= begin ? "right" : second >= end ? "left" : side;
    const there = typeof read === "string" ? read : read(second, facing);
    if (typeof there !== "string") return { statement, ...there };
    findings.push(...refuse("missing", "A movement of both sides since they began to touch", there, "Lay the movement of both sides first.").errors);
    return null;
  });
  return answerWith(places, findings);
}

type Places = readonly (AutoMovieKinematicsStatementMeasuring.IRolled | null)[];
