import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";

/** Sampling warnings belong to the request, independently of the outcome of any statement. */
export function tellSamples(report: IAutoMovieStagingReport): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const findings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  for (const { request, start, end, reason, distance } of report.samples ?? []) {
    const part = report.asked[request];
    if (reason !== undefined)
      findings.push(AutoMovieKinematicsFindingPlacing.write({
        kind: "unsupported", severity: "warning", segments: ["report", request],
        value: [start, end], expected: "A measurable stretch of the finished motion",
        reason: `${reason} This concerns ${start} s to ${end} s.`,
        fix: "Check the requested source, sample times and measurement settings.",
      }));
    else if (typeof part === "object" && part.type === "contact-sampling" &&
             distance !== undefined && distance > part.maxDistance)
      findings.push(AutoMovieKinematicsFindingPlacing.write({
        kind: "missed", severity: "warning", segments: ["report", request],
        value: distance, expected: `Sampled material slip of at most ${part.maxDistance} m`,
        reason: `Contact ${part.statement} slipped by ${distance} m from ${start} s to ${end} s.`,
        fix: "Check the relative motion of the two surfaces during this contact.",
      }));
  }
  return findings;
}
