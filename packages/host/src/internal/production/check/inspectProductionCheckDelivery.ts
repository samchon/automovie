import { AutoMovieCompilerCheckJudging } from "@automovie/compiler";
import type { IAutoMovieProductionCheckDelivery } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { readErrorCode } from "../../file/readErrorCode";
import type { IRenderReportReading } from "../../render/IRenderReportReading";
import { readRenderReport } from "../../render/readRenderReport";
import { PRODUCTION_FILES } from "../layout/PRODUCTION_FILES";

/**
 * Judge a delivery check by the latest render report and by the movie and the control
 * record beside it.
 *
 * @param check The production's delivery criterion.
 * @param root The directory holding the production and its outputs.
 * @param hashFile Digests the published movie's bytes with SHA-256.
 * @returns The compiler's verdict and its owning report.
 */
export async function inspectProductionCheckDelivery(
  check: IAutoMovieProductionCheckDelivery,
  root: string,
  hashFile: (file: string) => Promise<string>,
): Promise<AutoMovieCompilerCheckJudging.IVerdict> {
  const reportPath: string = path.resolve(root, check.report);
  const directory: string = path.dirname(reportPath);
  const reading: IRenderReportReading = await readRenderReport(
    reportPath,
    path.basename(check.report),
  );
  const published: string | null =
    reading.success && reading.report.status === "published"
      ? reading.report.video
      : null;
  return AutoMovieCompilerCheckJudging.delivery({
    check,
    reading,
    movie:
      published === null
        ? null
        : await readMovie(path.join(directory, published), root, hashFile),
    previous:
      !reading.success || published !== null || reading.report.output === null
        ? null
        : await findFile(path.resolve(directory, reading.report.output), root),
    controls:
      check.controls === undefined || check.controls.length === 0
        ? null
        : await readControls(
            path.join(
              directory,
              PRODUCTION_FILES.controls,
              PRODUCTION_FILES.record,
            ),
            root,
          ),
  });
}

async function readMovie(
  file: string,
  root: string,
  hashFile: (file: string) => Promise<string>,
): Promise<AutoMovieCompilerCheckJudging.IDeliveredMovie> {
  const name: string = path.relative(root, file);
  try {
    return { file: name, sha256: await hashFile(file) };
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return { file: name, sha256: null };
  }
}

/** The name of a file from the root, or `null` when it is gone. */
async function findFile(file: string, root: string): Promise<string | null> {
  try {
    return (await fs.stat(file)).isFile() ? path.relative(root, file) : null;
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return null;
  }
}

async function readControls(
  file: string,
  root: string,
): Promise<AutoMovieCompilerCheckJudging.IDeliveredControls> {
  const name: string = path.relative(root, file);
  try {
    return {
      file: name,
      found: true,
      value: JSON.parse(await fs.readFile(file, "utf8")) as unknown,
    };
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT" && !(error instanceof SyntaxError))
      throw error;
    return { file: name, found: false, value: null };
  }
}
