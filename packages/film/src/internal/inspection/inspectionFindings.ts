import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerVerdict,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";

/** Tell each sample that did not pass, with its subject and its second. */
export function inspectionFindings(
  request: IAutoMovieCompilerFilm.ICheck,
  samples: IAutoMovieCompilerFilm.IReport["samples"],
): IAutoMovieCompilerFinding[] {
  const findings: IAutoMovieCompilerFinding[] = [];
  const kind: AutoMovieFilmFindingKind = request.check === "clearance"
    ? "clearance"
    : request.check === "focus" || request.check === "exposure"
      ? "optics"
      : "framing";
  const expected: string = `A passing ${request.check} check for ${request.target}`;
  function add(
    result: IAutoMovieCompilerVerdict,
    path: (number | string)[],
    value: unknown,
  ): void {
    if (result.type === "proof") return;
    const uncertain: boolean = result.type === "undecided";
    const finding = filmFinding(
      "film.inspect",
      uncertain ? "uncertain" : kind,
      path,
      value,
      expected,
      result.type === "undecided"
        ? result.reason
        : `The requested ${request.check} condition failed.`,
      uncertain
        ? "Correct what the sample reads, such as a target without a place."
        : "Review the reported pose, camera settings and subject geometry.",
    );
    findings.push({
      ...finding,
      verdict: result,
      ...(result.type === "violation" ? { location: result.witness } : {}),
    });
  }
  for (const [i, sample] of samples.entries()) {
    if (sample.result === "passed" || sample.result === "excepted") continue;
    const location = { subject: request.target, filmTime: sample.filmSecond };
    const result: IAutoMovieCompilerVerdict = sample.result === "violated"
      ? {
          type: "violation",
          representation: "proxy",
          witness: location,
        }
      : {
          type: "undecided",
          representation: "proxy",
          reason: sample.sweep?.type === "uncertain"
            ? sample.sweep.reason
            : "The requested sample lacks sufficient evidence.",
        };
    add(result, ["samples", i], {
      filmSecond: sample.filmSecond,
      blocker: sample.blocker,
      ...(sample.exposure ? { exposure: sample.exposure } : {}),
    });
    if (result.type === "undecided")
      findings[findings.length -
      1] = { ...findings[findings.length - 1]!, location };
  }
  return findings;
}
