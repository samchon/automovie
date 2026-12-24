import type { AutoMovieCompilerSide, IAutoMovieResolvedStatement, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IRollingPair } from "./IRollingPair";
import { findSpin } from "./findSpin";
import { prepareRolling } from "./prepareRolling";
import { seePair } from "./seePair";

type Answer = IAutoMovieStagingResult<AutoMovieKinematicsSurfaceRolling.IFollowed, AutoMovieKinematicsSurfaceRolling.IFollowed | null>;

/** Follow the round side of a relation over the flat one, and give where it is at some seconds, as far as the movement is known. */
export function followRolling({ staging, seconds, pieces, statement, at, side, turns }: AutoMovieKinematicsSurfaceRolling.IProps): Answer {
  const refuse = (kind: "conflict" | "missing" | "range" | "uncalculated", expected: string, reason: string, fix: string) =>
    refuseWay("AutoMovieKinematicsSurfaceRolling.follow", { kind, value: null, expected, reason, fix }, ["statements", statement]);
  const findings: StagedFinding[] = [];
  const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
  if (resolved.statement.type !== "relation" || resolved.statement.meet !== "surfaces")
    return refuse("conflict", "A relation between surfaces", "Only surfaces that meet roll over each other.", "Ask it for a relation whose surfaces meet.");
  const pair: IRollingPair | string | null = seePair(staging, resolved.frames[0]!, resolved.frames[1]!);
  if (pair === null) return refuse("conflict", "A round surface on one side", "Both surfaces are flat, and none of them can roll.", "Ask it for a relation with a round side.");
  if (typeof pair === "string") return refuse("uncalculated", "One round and one flat surface", pair, "Name a site with a flat surface on one side.");

  const [begin, end]: readonly [number, number] = [seconds[resolved.from]!, seconds[resolved.to]!];
  const outside: number | undefined = Array.from(at).find((second: number): boolean => !(second >= begin && second <= end));
  if (outside !== undefined)
    findings.push(...refuse("range", "Seconds within the relation", `The surfaces touch from ${begin} s to ${end} s, and ${outside} s lies outside. The nearest second at which they touch is read.`, "Ask it for seconds at which the relation holds.").errors);
  const times: readonly number[] = Array.from(at, (second: number): number => Math.min(Math.max(second, begin), end));
  // The share of the error is that of the whole relation, so that no answer depends on the other seconds.
  const whole: number = Math.min(end, Math.max(...pieces.map(({ interval }): number => interval.end))) - begin;
  const read = prepareRolling(staging, pieces, pair, { start: begin, end: Math.max(begin, ...times) }, whole, turns);
  const places = times.map((second: number): AutoMovieKinematicsSurfaceRolling.IPlace | null => {
    // Nothing lies before the begin of the touch, and nothing behind its end.
    const facing: AutoMovieCompilerSide = second <= begin ? "right" : second >= end ? "left" : side;
    const there = typeof read === "string" ? read : read(second, facing);
    if (typeof there === "string") {
      findings.push(...refuse("missing", "A movement of both sides since they began to touch", there, "Lay the movement of both sides first.").errors);
      return null;
    }
    const { at: place, slip, turn, turnRate } = there;
    return { rolled: { statement, at: place, slip }, turn, turnRate };
  });
  return answerWith({ places, body: pair.round.body, spin: pair.round.body < 0 ? null : findSpin(staging.bodies[pair.round.body]!.rig, pair.round) }, findings);
}
