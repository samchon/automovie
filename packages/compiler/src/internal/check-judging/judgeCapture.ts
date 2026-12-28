import type {
  IAutoMovieCaptureRecord,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionCheck,
} from "@automovie/interface";

import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";
import type { ICaptureSelection } from "./ICaptureSelection";
import type { ICaptureSettled } from "./ICaptureSettled";
import { isChosenTime } from "./isChosenTime";
import { selectCaptureCells } from "./selectCaptureCells";

/** Judge a capture check by the cells whose stills still have their recorded bytes. */
export function judgeCapture(
  props: AutoMovieCompilerCheckJudging.ICaptureProps,
  selected: ICaptureSelection | ICaptureSettled = selectCaptureCells(props),
): AutoMovieCompilerCheckJudging.IVerdict {
  const { check, digests }: AutoMovieCompilerCheckJudging.ICaptureProps = props;
  if (selected.type === "settled") return selected.verdict;
  const { capture, cells }: ICaptureSelection = selected;
  const at: IAutoMovieProductionCheck.ICaptureTime = check.at;
  function tell(
    state: AutoMovieCompilerCheckJudging.IVerdict["state"],
    message: string,
  ): AutoMovieCompilerCheckJudging.IVerdict {
    return { state, message, evidence: check.record };
  }

  const expected: number =
    at.type === "second" ? 1 : at.endFrame - at.fromFrame;
  const observed: Set<number> = new Set();
  let from: number = Infinity;
  let to: number = -Infinity;
  for (const { file, fileSha256, time } of cells) {
    const digest: string | null = digests.get(file) ?? null;
    if (digest === null || digest !== fileSha256) continue;
    observed.add(time.frame ?? time.seconds);
    from = Math.min(from, time.seconds);
    to = Math.max(to, time.seconds);
  }
  if (observed.size !== expected)
    return tell(
      "unobserved",
      `Only ${observed.size}/${expected} requested samples have checked coverage and matching stills. Recapture the requested samples.`,
    );

  let hasOverlap: boolean = false;
  for (const episode of capture.episodes) {
    if (
      episode.scope !== check.occurrence ||
      episode.worst.finding.check !== check.diagnostic.check ||
      episode.worst.finding.key !== check.diagnostic.key ||
      !overlaps(episode, from, to)
    )
      continue;
    hasOverlap = true;
    const { worst } = episode;
    if (
      worst.finding.category === "error" &&
      worst.finding.confidence === "confirmed" &&
      isChosenTime(at, worst.time)
    )
      return tell("failed", worst.finding.message);
  }
  if (hasOverlap)
    return tell(
      "unobserved",
      "Retake the finding's interval to separate possible or neighboring defects.",
    );
  if (
    capture.unmatched.some(
      (entry: IAutoMovieCaptureRecord.IUnmatchedError): boolean =>
        entry.scope === check.occurrence &&
        entry.check === check.diagnostic.check &&
        entry.key === check.diagnostic.key &&
        touches(entry.uncovered, from, to),
    )
  )
    return tell(
      "unobserved",
      "The comparison lacks coverage of an error affecting this selection. Capture both affected intervals.",
    );
  return tell(
    "passed",
    `${observed.size} requested ${observed.size === 1 ? "sample" : "samples"} checked.`,
  );
}

/** Whether the seen extent of an episode, its worst sample included, meets the seconds. */
function overlaps(
  { first, last, worst }: IAutoMovieInspectionDiagnostics.IEpisode,
  from: number,
  to: number,
): boolean {
  const a: number = first.time.filmTime;
  const b: number = last.filmTime;
  const c: number = worst.time.filmTime;
  return Math.min(a, b, c) <= to && from <= Math.max(a, b, c);
}

/** Whether an uncovered interval meets the seconds. One of unknown extent may. */
function touches(
  ranges: readonly IAutoMovieInspectionDiagnostics.IInterval[] | undefined,
  from: number,
  to: number,
): boolean {
  return (
    ranges === undefined ||
    ranges.length === 0 ||
    ranges.some(
      ({ start, end }: IAutoMovieInspectionDiagnostics.IInterval): boolean =>
        start <= to && from <= end,
    )
  );
}
