import { AutoMovieCompilerCheckJudging } from "@automovie/compiler";
import type { IAutoMovieProductionCheckReview } from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { IAutoMovieHostReviewObservation } from "../../../review/IAutoMovieHostReviewObservation";
import { readErrorCode } from "../../file/readErrorCode";
import { REVIEW_ACTIVITIES } from "../../review/REVIEW_ACTIVITIES";
import { REVIEW_DECISIONS } from "../../review/REVIEW_DECISIONS";
import { readReviewObservation } from "../../review/readReviewObservation";
import { sameReviewFile } from "../../review/sameReviewFile";

/**
 * Judge a review check by the observation that a person recorded of its file.
 *
 * @param check The production's required file observation and frame interval.
 * @param root The production directory that resolves both source files.
 * @param hashFile Digests a reviewed file's bytes with SHA-256.
 * @returns The compiler's verdict and its owning observation.
 */
export async function inspectProductionCheckReview(
  check: IAutoMovieProductionCheckReview,
  root: string,
  hashFile: (file: string) => Promise<string>,
): Promise<AutoMovieCompilerCheckJudging.IVerdict> {
  return AutoMovieCompilerCheckJudging.review({
    check,
    record: await readRecord(check, root, hashFile),
  });
}

async function readRecord(
  check: IAutoMovieProductionCheckReview,
  root: string,
  hashFile: (file: string) => Promise<string>,
): Promise<AutoMovieCompilerCheckJudging.IReviewRecord> {
  let source: string;
  try {
    source = await fs.readFile(path.resolve(root, check.observation), "utf8");
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return { type: "missing" };
  }
  let observation: IAutoMovieHostReviewObservation;
  try {
    observation = readReviewObservation(JSON.parse(source) as unknown);
  } catch (error) {
    return {
      type: "damaged",
      reason:
        error instanceof SyntaxError
          ? "Invalid file review JSON"
          : error instanceof Error
            ? error.message
            : String(error),
    };
  }
  const file: string = path.resolve(root, check.file);
  const { viewed, decision }: IAutoMovieHostReviewObservation = observation;
  const sameFile: boolean = await sameReviewFile(
    path.resolve(root, observation.file),
    file,
  );
  return {
    type: "reviewed",
    observation,
    sameFile,
    sha256: sameFile ? await digest(file, hashFile) : null,
    span: viewed === null ? null : REVIEW_ACTIVITIES[viewed].span,
    accepts: decision !== null && REVIEW_DECISIONS[decision].passes,
  };
}

/** Digest a file, or tell with `null` that it is gone. */
async function digest(
  file: string,
  hashFile: (file: string) => Promise<string>,
): Promise<string | null> {
  try {
    return await hashFile(file);
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return null;
  }
}
