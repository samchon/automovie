import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";

/** Tell each sample that did not pass, with its subject and its second. */
export function inspectionFindings(
  request: IAutoMovieCompilerFilm.ICheck,
  samples: IAutoMovieCompilerFilm.IReport["samples"],
): IAutoMovieCompilerFinding[] {
  const kind: AutoMovieFilmFindingKind = request.check === "clearance"
    ? "clearance"
    : ["focus", "exposure", "accuracy"].includes(request.check)
      ? "optics"
      : "framing";
  return samples.flatMap((sample, i): IAutoMovieCompilerFinding[] => {
    if (sample.result === "passed" || sample.result === "excepted") return [];
    const uncertain: boolean = sample.result === "undecided";
    return [{
      ...filmFinding(
        "film.inspect",
        uncertain ? "uncertain" : kind,
        ["samples", i],
        {
          filmSecond: sample.filmSecond,
          blocker: sample.blocker,
          ...(sample.exposure ? { exposure: sample.exposure } : {}),
          ...(sample.framed === undefined ? {} : { framed: sample.framed }),
        },
        `A passing ${request.check} check for ${request.target}`,
        uncertain
          ? "The requested sample lacks sufficient evidence."
          : `The requested ${request.check} condition failed.`,
        uncertain
          ? "Correct what the sample reads, such as a target without a place."
          : request.check === "accuracy"
            ? "State a smaller tolerance in the staging, or let more pixels of error show."
            : "Review the reported pose, camera settings and subject geometry.",
      ),
      location: { subject: request.target, filmTime: sample.filmSecond },
    }];
  });
}
