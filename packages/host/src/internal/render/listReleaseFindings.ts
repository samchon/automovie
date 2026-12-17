import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IBlockingGroup } from "./IBlockingGroup";

/**
 * Rank up to five blocking inspection codes by episode count. Each cursor
 * identifies the earliest recorded blocking observation for that code.
 *
 * A content finding whose detector `skip` names does not block; a transparent
 * render skips `black`, which reads a transparent frame as black.
 */
export function listReleaseFindings(
  gate: AutoMovieHostRender.IRenderVideoReleasePolicy,
  diagnostics: IAutoMovieDrawnVideoResult["diagnostics"] | null,
  delivery: readonly IAutoMovieDeliveryContentAudit.IFinding[],
  skip: readonly string[] = [],
): string[] {
  const details: string[] = [];
  if (diagnostics?.hasBlockingFinding) {
    const groups: Map<string, IBlockingGroup> = new Map();
    for (const { first, worst } of diagnostics.episodes) {
      if (!gate.isBlockingInspectionFinding(worst.finding)) continue;
      const sample: IAutoMovieInspectionDiagnostics.IObservation =
        gate.isBlockingInspectionFinding(first.finding) ? first : worst;
      const code: string = sample.finding.code;
      const group: IBlockingGroup = groups.get(code) ??
        { count: 0, earliest: sample, paths: new Set<string>() };
      if (group.count++ === 0) groups.set(code, group);
      if (sample.time.filmTime < group.earliest.time.filmTime)
        group.earliest = sample;
      for (const path of sample.finding.paths) group.paths.add(path);
      for (const path of worst.finding.paths) group.paths.add(path);
    }
    if (groups.size === 0) details.push("Scene inspection failed");
    for (const { count, earliest, paths: affected } of [...groups.values()]
      .sort((a: IBlockingGroup, b: IBlockingGroup): number =>
        b.count - a.count || a.earliest.time.filmTime - b.earliest.time.filmTime)
      .slice(0, 5)) {
      const { finding, time }: IAutoMovieInspectionDiagnostics.IObservation = earliest;
      const paths: string = [...affected].join(", ");
      details.push(
        finding.code + cursor(time.filmTime, time.outputFrame) +
          (count === 1 && paths === "" ? "" :
            ` [${count} episode${count === 1 ? "" : "s"}${paths === "" ? "" : ": " + paths}]`),
      );
    }
  }
  if (diagnostics?.unresolvedRequiredCoverage) {
    const unresolved:
      | IAutoMovieInspectionDiagnostics.ICoverageRange
      | undefined = diagnostics.coverage.find(
      ({ coverage }: IAutoMovieInspectionDiagnostics.ICoverageRange): boolean =>
        gate.isUnresolvedRequiredCoverage(coverage),
    );
    details.push(
      unresolved === undefined
        ? "Required scene inspection coverage is unresolved"
        : "Required scene " +
            unresolved.coverage.check +
            " coverage is unresolved" +
            cursor(unresolved.first.filmTime, unresolved.first.outputFrame),
    );
  }

  for (const finding of delivery) {
    if (!finding.blocking) continue;
    if (finding.kind !== "content") {
      details.push(finding.media + ": " + finding.reason);
      continue;
    }
    if (skip.includes(finding.detector)) continue;
    const {
      ticks,
      timeBase: [numerator, denominator],
    }: IAutoMovieDeliveryContentAudit.ITimestamp = finding.start;
    details.push(
      finding.outcome +
        " " +
        finding.detector +
        cursor((ticks * numerator) / denominator, finding.firstOutputFrame),
    );
  }
  return details;
}

/**
 * Formats the available output frame and film seconds without inventing an
 * audio frame.
 */
function cursor(seconds: number, frame?: number): string {
  return (
    (frame === undefined ? "" : " at frame " + frame) + " (" + seconds + " s)"
  );
}
