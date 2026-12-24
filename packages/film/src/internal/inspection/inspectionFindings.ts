import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerVerdict,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";

export function inspectionFindings(
  request: IAutoMovieCompilerFilm.ICheck,
  verdict: IAutoMovieCompilerFilm.IReport["verdict"],
  samples: IAutoMovieCompilerFilm.IReport["samples"],
  evidence: IAutoMovieCompilerFilm.IReport["evidence"],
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
        ? "Inspect the available representation or request an explicit sample grid."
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
          representation: request.representation,
          witness: location,
        }
      : {
          type: "undecided",
          representation: request.representation,
          reason: sample.sweep?.type === "uncertain"
            ? sample.sweep.reason
            : request.representation !== "proxy" && (request.check === "clearance" || request.check === "visibility")
              ? "Distances are measured to the proxy shapes only."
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
  for (const [i, row] of evidence.entries())
    add(row.verdict, ["evidence", i], { shapes: row.shapes, domain: row.domain });
  if (
    !evidence.length &&
    (verdict.type === "violation" ||
    verdict.type === "undecided")
  )
    add(verdict, ["interval"], request.interval);
  return findings;
}
