import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

/** Format a human verdicts report into a concise, deterministic diagnostic summary. */
export function describeHumanVerdicts(
  report: IAutoMovieMotionHumanVerdicts.IReport,
): string {
  if (report.clean) return "All physical bounds hold.";
  const lines: string[] = [];
  for (const finding of report.findings) {
    const at: string = finding.act ? `${finding.subject} (${finding.act}#${finding.instance})` : finding.subject;
    lines.push(
      `${finding.check} on ${at} at ${finding.time.toFixed(3)} s (${finding.where}): ` +
        `${finding.value} > ${finding.limit}`,
    );
  }
  for (const error of report.errors ?? []) lines.push(`error (${error.path}): ${error.reason}`);
  return lines.join("; ");
}
