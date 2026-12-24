import path from "node:path";

import type { AutoMovieHostCandidate } from "../../candidate/AutoMovieHostCandidate";
import type { IAutoMovieHostCandidateRecord } from "../../candidate/IAutoMovieHostCandidateRecord";
import { hashFile } from "../file/hashFile";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import type { IRenderReportReading } from "../render/IRenderReportReading";
import { readRenderReport } from "../render/readRenderReport";

/**
 * Identify the presented file. A render report binds the file it published
 * beside itself by SHA-256. A plain file uses the commissioned output as its
 * subject. Both variants record paths relative to the production.
 */
export async function readCandidateFile(
  root: string,
  output: string,
  source: AutoMovieHostCandidate.ISource,
): Promise<
  Pick<
    IAutoMovieHostCandidateRecord.ICandidate,
    "subject" | "file" | "sha256" | "revision"
  >
> {
  if (source.type === "file") {
    const file: string = inside(root, source.file);
    return {
      subject: output,
      file: posix(root, file),
      sha256: await hashFile(file),
      revision: null,
    };
  }
  const reportPath: string = inside(root, source.report);
  const reading: IRenderReportReading = await readRenderReport(
    reportPath,
    source.report,
  );
  if (!reading.success) throw new Error(`${reading.reason}.`);
  const { report }: IRenderReportReading.ISuccess = reading;
  if (
    report.status !== "published" ||
    report.subject === null ||
    report.video === null
  )
    throw new Error(
      `${source.report} describes a ${report.status} render, not a presented file.`,
    );
  const file: string = inside(
    root,
    path.join(path.dirname(reportPath), report.video),
  );
  const sha256: string = await hashFile(file);
  if (sha256 !== report.source?.sha256)
    throw new Error(
      `${posix(root, file)} differs from the SHA-256 in ${source.report}.`,
    );
  return {
    subject: report.subject,
    file: posix(root, file),
    sha256,
    revision: report.revision,
  };
}

function inside(root: string, reference: string): string {
  const file: string = path.resolve(root, reference);
  if (
    path.relative(root, file) === "" ||
    !isProductionCheckPathWithin(root, file)
  )
    throw new Error(`${reference} is outside the production.`);
  return file;
}

function posix(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join("/");
}
