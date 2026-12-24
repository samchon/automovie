import type {
  IAutoMovieControlRecord,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDrawnVideoResult,
  IAutoMovieProductionCheck,
  IAutoMovieProductionCheckDelivery,
} from "@automovie/interface";
import { createHash, type Hash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { IRenderReport } from "../../render/IRenderReport";
import type { IRenderReportReading } from "../../render/IRenderReportReading";
import { readRenderReport } from "../../render/readRenderReport";
import { formatCount } from "../../text/formatCount";
import { PRODUCTION_FILES } from "../layout/PRODUCTION_FILES";

/**
 * Verify the promoted movie beside its report using the digest of the staged
 * bytes audited before publication. Required controls carry the same digest. A
 * movie that was published with findings fails the criterion, and so does a
 * failed attempt, which reports any previous movie separately.
 *
 * @param check The production's delivery criterion.
 * @param root The directory holding the production and its outputs.
 * @param hashFile Digests the promoted movie's bytes with SHA-256.
 * @returns The file-binding verdict and its owning report.
 */
export async function inspectProductionCheckDelivery(
  check: IAutoMovieProductionCheckDelivery,
  root: string,
  hashFile: (file: string) => Promise<string>,
): Promise<
  Pick<IAutoMovieProductionCheck.IResult, "state" | "message" | "evidence">
> {
  const evidence: string = check.report;
  const reportPath: string = path.resolve(root, evidence);
  const reading: IRenderReportReading = await readRenderReport(
    reportPath,
    path.basename(evidence),
  );
  if (!reading.success)
    return reading.type === "missing"
      ? {
          state: "not-run",
          message: `Render ${check.subject} and inspect its latest report.`,
          evidence,
        }
      : {
          state: "unobserved",
          message: `Rerender ${check.subject}: ${reading.reason}.`,
          evidence,
        };
  const { report }: IRenderReportReading.ISuccess = reading;
  if (report.subject !== check.subject)
    return {
      state: "unobserved",
      message: `The report does not describe ${check.subject}.`,
      evidence,
    };
  if (
    report.status !== "published" ||
    report.video === null ||
    report.source === null
  ) {
    let previous: string | null = null;
    if (report.output !== null) {
      const former: string = path.resolve(
        path.dirname(reportPath),
        report.output,
      );
      try {
        if ((await fs.stat(former)).isFile())
          previous = path.relative(root, former);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    return {
      state: "failed",
      message:
        `Latest render ${report.status}. ${report.failure?.message ?? "Inspect the render report."}` +
        (previous === null ? "" : ` Previous output: ${previous}.`),
      evidence,
    };
  }
  const directory: string = path.dirname(reportPath);
  const file: string = path.join(directory, report.video);
  let hash: string;
  try {
    hash = await hashFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return {
      state: "unobserved",
      message: `Restore the published movie at ${path.relative(root, file)}.`,
      evidence,
    };
  }
  if (hash !== report.source.sha256)
    return {
      state: "stale",
      message: `The bytes of ${report.video} differ from its published report.`,
      evidence,
    };

  if (report.findings !== undefined && report.findings.length !== 0)
    return {
      state: "failed",
      message: `${path.relative(root, file)} is published with ${formatCount(report.findings.length, "finding")}: ${report.findings.join(" | ")}`,
      evidence,
    };
  const match: string = `Published bytes match ${path.relative(root, file)}.`;
  if (check.controls === undefined || check.controls.length === 0)
    return { state: "passed", message: match, evidence };
  const { frames }: IRenderReportReading.IReport = report;
  const expected: IAutoMovieDeliveryContentAudit.IPropsExpected | undefined =
    report.delivery?.expected;
  if (
    frames.length === 0 ||
    frames.length !== expected?.frameCount ||
    frames.some(
      ({ index }: IRenderReport["frames"][number], order: number): boolean =>
        index !== order,
    )
  )
    return {
      state: "unobserved",
      message: `Rerender ${check.subject} to record the frame indices and times for its required controls.`,
      evidence,
    };
  const recordPath: string = path.join(
    directory,
    PRODUCTION_FILES.controls,
    PRODUCTION_FILES.record,
  );
  const controlEvidence: string = path.relative(root, recordPath);
  const controls: Pick<
    IAutoMovieProductionCheck.IResult,
    "state" | "message" | "evidence"
  > = await inspectControlRecord({
    recordPath,
    evidence: controlEvidence,
    subject: check.subject,
    hash,
    expected,
    frames,
    required: check.controls,
  });
  return controls.state === "passed"
    ? { state: "passed", message: `${match} ${controls.message}`, evidence }
    : controls;
}

async function inspectControlRecord(
  props: IInspectControlRecordProps,
): Promise<
  Pick<IAutoMovieProductionCheck.IResult, "state" | "message" | "evidence">
> {
  const {
    recordPath,
    evidence,
    subject,
    hash,
    expected,
    frames,
  }: IInspectControlRecordProps = props;
  const required: string[] = [...new Set(props.required)];
  const passes: string = required.join(", ");
  function unobserved(
    message: string,
  ): Pick<IAutoMovieProductionCheck.IResult, "state" | "message" | "evidence"> {
    return {
      state: "unobserved",
      message,
      evidence,
    };
  }
  let controls: IAutoMovieControlRecord | null;
  try {
    controls = JSON.parse(
      await fs.readFile(recordPath, "utf8"),
    ) as IAutoMovieControlRecord | null;
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code !== "ENOENT" &&
      !(error instanceof SyntaxError)
    )
      throw error;
    return unobserved(
      `Restore the control record for ${passes} at ${evidence}.`,
    );
  }
  if (
    controls === null ||
    typeof controls.film !== "string" ||
    !validDigest(controls.filmSha256)
  )
    return unobserved(
      `Render ${passes} to record the subject and film digest.`,
    );
  if (controls.film !== subject || controls.filmSha256 !== hash)
    return {
      state: "stale",
      message: "The control record is bound to a different film.",
      evidence,
    };
  if (!matchesClock(controls.clock, expected))
    return unobserved(
      `Render ${passes} with a control record matching the movie frame count and rate.`,
    );
  const channels: readonly IAutoMovieControlRecord.IChannel[] = Array.isArray(
    controls.channels,
  )
    ? controls.channels
    : [];
  const incomplete: string[] = required.filter((pass: string): boolean => {
    const matches: IAutoMovieControlRecord.IChannel[] = channels.filter(
      (channel: IAutoMovieControlRecord.IChannel): boolean =>
        channel?.pass === pass,
    );
    return matches.length !== 1 || !completeSequence(matches[0]!, frames);
  });
  if (incomplete.length !== 0)
    return unobserved(
      `Render a complete control record for ${incomplete.join(", ")}.`,
    );
  return {
    state: "passed",
    message: `The control record for ${passes} matches at ${evidence}. Use its frame digests to verify the image files for transfer.`,
    evidence,
  };
}

function matchesClock(
  clock: IAutoMovieControlRecord.IClock | null | undefined,
  expected:
    | Pick<
        IAutoMovieDeliveryContentAudit.IPropsExpected,
        "frameRate" | "frameCount"
      >
    | null
    | undefined,
): boolean {
  const count: number | undefined = expected?.frameCount;
  const rate:
    | Pick<
        IAutoMovieDeliveryContentAudit.IPropsExpected,
        "frameRate" | "frameCount"
      >["frameRate"]
    | undefined = expected?.frameRate;
  const controlRate: IAutoMovieControlRecord.IClock["frameRate"] | undefined =
    clock?.frameRate;
  return (
    typeof count === "number" &&
    Number.isSafeInteger(count) &&
    count > 0 &&
    clock?.frameCount === count &&
    Array.isArray(controlRate) &&
    controlRate.length === 2 &&
    Array.isArray(rate) &&
    rate.length === 2 &&
    rate.every(
      (term: number, index: number): boolean =>
        Number.isSafeInteger(term) && term > 0 && controlRate[index] === term,
    )
  );
}

function completeSequence(
  channel: IAutoMovieControlRecord.IChannel,
  reported: readonly Pick<
    IAutoMovieDrawnVideoResult["frames"][number],
    "index" | "seconds"
  >[],
): boolean {
  if (
    channel.frameCount !== reported.length ||
    !Array.isArray(channel.frames) ||
    channel.frames.length !== reported.length ||
    channel.convention?.pass !== channel.pass ||
    typeof channel.inputPattern !== "string" ||
    channel.inputPattern.trim() === ""
  )
    return false;

  const sequence: Hash = createHash("sha256");
  for (const [index, frame] of channel.frames.entries()) {
    if (
      frame?.index !== index ||
      frame.seconds !== reported[index]!.seconds ||
      !validDigest(frame.sha256)
    )
      return false;
    sequence.update(`${frame.sha256}\n`);
  }
  return sequence.digest("hex") === channel.sequenceSha256;
}

function validDigest(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === 64 &&
    /^[a-f0-9]+$/u.test(value)
  );
}

interface IInspectControlRecordProps {
  recordPath: string;
  evidence: string;
  subject: string;
  hash: string;
  expected:
    | Pick<
        IAutoMovieDeliveryContentAudit.IPropsExpected,
        "frameRate" | "frameCount"
      >
    | undefined;
  frames: readonly Pick<
    IAutoMovieDrawnVideoResult["frames"][number],
    "index" | "seconds"
  >[];
  required: readonly string[];
}
