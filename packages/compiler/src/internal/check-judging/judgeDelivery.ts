import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";
import { judgeControls } from "./judgeControls";

/** Judge a delivery check by the report, the movie and the controls beside it. */
export function judgeDelivery(
  { check, reading, movie, previous, controls }: AutoMovieCompilerCheckJudging.IDeliveryProps,
): AutoMovieCompilerCheckJudging.IVerdict {
  function tell(
    state: AutoMovieCompilerCheckJudging.IVerdict["state"],
    message: string,
  ): AutoMovieCompilerCheckJudging.IVerdict {
    return { state, message, evidence: check.report };
  }
  if (!reading.success)
    return reading.type === "missing"
      ? tell("not-run", `Render ${check.subject} and inspect its latest report.`)
      : tell("unobserved", `Rerender ${check.subject}: ${reading.reason}.`);
  const { report }: AutoMovieCompilerCheckJudging.IDeliveryRead = reading;
  if (report.subject !== check.subject)
    return tell(
      "unobserved",
      `The report does not describe ${check.subject}.`,
    );
  if (
    report.status !== "published" || report.source === null || movie === null
  )
    return tell(
      "failed",
      `Latest render ${report.status}. ${report.failure?.message ?? "Inspect the render report."}` +
        (previous === null ? "" : ` Previous output: ${previous}.`),
    );
  if (movie.sha256 === null)
    return tell(
      "unobserved",
      `Restore the published movie at ${movie.file}.`,
    );
  if (movie.sha256 !== report.source.sha256)
    return tell(
      "stale",
      `The bytes of ${report.video} differ from its published report.`,
    );
  if (report.findings !== undefined && report.findings.length !== 0)
    return tell(
      "failed",
      `${movie.file} is published with ${report.findings.length} ${report.findings.length === 1 ? "finding" : "findings"}: ${report.findings.join(" | ")}`,
    );

  const match: string = `Published bytes match ${movie.file}.`;
  if (
    controls === null ||
    check.controls === undefined ||
    check.controls.length === 0
  )
    return tell("passed", match);
  const { frames }: AutoMovieCompilerCheckJudging.IDeliveryReport = report;
  const expected: AutoMovieCompilerCheckJudging.IDeliveryAudit["expected"] | undefined =
    report.delivery?.expected;
  if (
    expected === undefined ||
    frames.length === 0 ||
    frames.length !== expected.frameCount ||
    frames.some(
      (
        { index }: AutoMovieCompilerCheckJudging.IDeliveredFrame,
        order: number,
      ): boolean => index !== order,
    )
  )
    return tell(
      "unobserved",
      `Rerender ${check.subject} to record the frame indices and times for its required controls.`,
    );
  const verdict: AutoMovieCompilerCheckJudging.IVerdict = judgeControls({
    subject: check.subject,
    sha256: movie.sha256,
    expected,
    frames,
    controls,
    passes: [...new Set(check.controls)],
  });
  return verdict.state === "passed"
    ? tell("passed", `${match} ${verdict.message}`)
    : verdict;
}
