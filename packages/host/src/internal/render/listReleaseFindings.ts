import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDeliveryContentAuditContentFinding,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IBlockingGroup } from "./IBlockingGroup";

/**
 * Rank every blocking inspection code by episode count. Each cursor
 * identifies the earliest recorded blocking observation for that code.
 *
 * A content finding whose detector `checks` leaves out is not listed. Each
 * other one says whether the drawn film has the stretch or the encoding added
 * it. A drawn one gives the entry that declares it.
 *
 * @param evidence The audited streams and the measurement of the encoder's own
 *   input, which says why a stretch could not be compared.
 */
export function listReleaseFindings(
  gate: AutoMovieHostRender.IRenderVideoReleasePolicy,
  diagnostics: IAutoMovieDrawnVideoResult["diagnostics"] | null,
  delivery: readonly IAutoMovieDeliveryContentAudit.IFinding[],
  checks?: readonly string[],
  evidence?: Pick<
    IAutoMovieDeliveryContentAudit.IResult,
    "streams" | "reference"
  >,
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
        b.count - a.count || a.earliest.time.filmTime - b.earliest.time.filmTime)) {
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
      details.push(
        finding.media +
          (finding.role === undefined ? "" : ` "${finding.role}"`) +
          ": " +
          finding.reason,
      );
      continue;
    }
    if (checks?.includes(finding.detector) === false) continue;
    details.push(
      finding.outcome +
        " " +
        finding.detector +
        cursor(toSeconds(finding.start), finding.firstOutputFrame) +
        ` to ${toSeconds(finding.end)} s: ` +
        tellOrigin(finding, findReference(finding, evidence)),
    );
  }
  return details;
}

/** The input of the stream a finding is of: the picture, or the sound of its place. */
function findReference(
  {
    media,
    streamIndex,
  }: Pick<
    IAutoMovieDeliveryContentAuditContentFinding,
    "media" | "streamIndex"
  >,
  evidence:
    | Pick<IAutoMovieDeliveryContentAudit.IResult, "streams" | "reference">
    | undefined,
): IAutoMovieDeliveryContentAudit.IStream | undefined {
  if (media === "video") return evidence?.reference?.video;
  const place: number | undefined = evidence?.streams.audio.findIndex(
    (stream: IAutoMovieDeliveryContentAudit.IStream): boolean =>
      stream.success && stream.index === streamIndex,
  );
  return place === undefined ? undefined : evidence?.reference?.audio?.[place];
}

/** Say where a stretch comes from, and how to declare a drawn one. */
function tellOrigin(
  {
    outcome,
    detector,
    media,
    role,
    start,
    end,
  }: IAutoMovieDeliveryContentAuditContentFinding,
  reference: IAutoMovieDeliveryContentAudit.IStream | undefined,
): string {
  const input: string =
    media === "video"
      ? "the drawn film"
      : `the soundtrack ${role === undefined ? "" : `"${role}" `}given to the encoder`;
  if (outcome === "drawn")
    return `${input} has it; when it is meant, add { detector: "${detector}", start: ${writeTime(start)}, end: ${writeTime(end)} } to delivery.allowances`;
  if (outcome === "unexpected")
    return `the encoding added it, ${input} does not have it; delivery.allowances cannot cover it`;
  const reason: string =
    reference?.success === false && reference.type === "uncovered"
      ? reference.reason
      : "its measurement does not cover the film";
  return `${input} could not be compared (${reason}), so the encoding may have added it; delivery.allowances cannot cover it`;
}

/** The exact time as an allowance states it. */
function writeTime({
  ticks,
  timeBase,
}: IAutoMovieDeliveryContentAudit.ITimestamp): string {
  return `{ ticks: ${ticks}, timeBase: [${timeBase.join(", ")}] }`;
}

/** Seconds for reading, to the millisecond. */
function toSeconds({
  ticks,
  timeBase,
}: IAutoMovieDeliveryContentAudit.ITimestamp): number {
  return Number(((ticks * timeBase[0]) / timeBase[1]).toFixed(3));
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
