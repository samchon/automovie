import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import { stageCase } from "../../playground/package/stageCase";
import { stageComposition } from "../../playground/package/stageComposition";
import type { IScenePart } from "../../scenes/structures/IScenePart";
import type { IStagedTake } from "../structures/IStagedTake";
import type { ITakeVerdict } from "../structures/ITakeVerdict";
import { judgeTake } from "./judgeTake";
import { takeTimeline } from "./takeTimeline";

/**
 * Compile what a part of a scene plays and judge it.
 *
 * One that is not all as declared still gives a take, whose verdict and findings say
 * what is missing. Only one for which there is nothing to draw gives none.
 *
 * @param id The id of the staging.
 * @param session A session for many takes, which the caller closes, so that the same person is
 *   built once. One of its own when absent.
 */
export function computeStagedTake(
  id: string,
  plays: IScenePart.Played,
  session?: AutoMovieCompiler,
): IAutoMovieResult<IStagedTake, IAutoMovieError, null> {
  const compiler: AutoMovieCompiler = session ?? new AutoMovieCompiler();
  try {
    const { staging, declarations, acts, findings, omitted, misses } = plays.type === "case"
      ? stageCase(id, plays)
      : stageComposition(id, plays.composition, plays.expects, compiler);
    const declared = compiler.replace([...declarations]);
    const compiled = compiler.staging.compile({ staging });
    const told: readonly IAutoMovieError[] = [
      ...findings, ...[declared, compiled].flatMap((result) => [...(result.success ? [] : result.errors), ...(result.warnings ?? [])]),
    ];
    const compilation = compiled.value;
    if (compilation === null) return { success: false, value: null, errors: [...told] };
    const { statements } = staging;
    return {
      success: true,
      value: {
        compilation, declarations, omitted, findings: told,
        timeline: takeTimeline({ acts, statements, motion: compilation.motion }),
        verdict: withoutOmitted(judgeTake({ statements, compilation, ...(misses === undefined ? {} : { misses }) }), omitted),
      },
    };
  } finally {
    if (session === undefined) compiler.close();
  }
}

/** A take that lacks a body or an act is no take of its composition, whatever the rest does. */
function withoutOmitted(verdict: ITakeVerdict, omitted: readonly string[]): ITakeVerdict {
  if (omitted.length === 0) return verdict;
  return {
    outcome: "failed",
    findings: [
      ...omitted.map((subject): ITakeVerdict.IFinding => ({
        level: "failed", subject, interval: { start: 0, end: 0 }, worst: null, remains: null, against: [],
        reason: "It could not be staged, and the findings say why.",
      })),
      ...verdict.findings,
    ],
  };
}
