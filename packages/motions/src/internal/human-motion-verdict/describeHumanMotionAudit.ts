import type { IAutoMovieMotionHumanAudit } from "@automovie/interface";

/** Report speed in metres per second and distance in millimetres. */
export function describeHumanMotionAudit(
  report: IAutoMovieMotionHumanAudit.IReport,
): string {
  if (report.findings.length === 0) return "clean";
  return report.findings
    .map((f: IAutoMovieMotionHumanAudit.IFinding): string =>
      f.check === "speed"
        ? `speed ${f.value.toFixed(2)} m/s > ${f.limit} at ${f.time.toFixed(3)} s (${f.where})`
        : `${f.check} ${(f.value * 1000).toFixed(1)} mm > ${(f.limit * 1000).toFixed(1)} at ${f.time.toFixed(3)} s (${f.where})`,
    )
    .join("; ");
}
