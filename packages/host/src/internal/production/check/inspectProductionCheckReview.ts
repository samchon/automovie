import type {
  IAutoMovieProductionCheck,
  IAutoMovieProductionCheckReview,
} from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { IAutoMovieHostReviewObservation } from "../../../review/IAutoMovieHostReviewObservation";
import { REVIEW_ACTIVITIES } from "../../review/REVIEW_ACTIVITIES";
import { REVIEW_DECISIONS } from "../../review/REVIEW_DECISIONS";
import { readReviewObservation } from "../../review/readReviewObservation";
import { sameReviewFile } from "../../review/sameReviewFile";

/**
 * Check the existing review owner's explicit observation of the exact file. Its
 * author, activity, actual frame scope and decision are all required, so a
 * machine locator or another activity satisfies no check.
 *
 * @param check The production's required file observation and frame interval.
 * @param root The production directory that resolves both source files.
 * @param hashFile Digests a reviewed file's bytes with SHA-256.
 * @returns The current review outcome and its owning observation.
 */
export async function inspectProductionCheckReview(
  check: IAutoMovieProductionCheckReview,
  root: string,
  hashFile: (file: string) => Promise<string>,
): Promise<
  Pick<IAutoMovieProductionCheck.IResult, "state" | "message" | "evidence">
> {
  const evidence: string = check.observation;
  const { fromFrame, endFrame }: IAutoMovieProductionCheckReview["frames"] =
    check.frames;
  if (fromFrame < 0 || fromFrame >= endFrame)
    throw new Error(
      "A review check needs a nonempty zero-based frame interval.",
    );
  const frames: string =
    endFrame - fromFrame === 1
      ? `frame ${fromFrame}`
      : `frames ${fromFrame}–${endFrame - 1}`;
  function pending(message: string) {
    return {
      state: "awaiting-review" as const,
      message,
      evidence,
    };
  }
  let source: string;
  try {
    source = await fs.readFile(path.resolve(root, evidence), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return pending(`Record ${check.viewed} review of ${frames}.`);
  }
  let value: IAutoMovieHostReviewObservation;
  try {
    value = readReviewObservation(JSON.parse(source) as unknown);
  } catch (error) {
    const reason: string =
      error instanceof SyntaxError
        ? "Invalid file review JSON"
        : error instanceof Error
          ? error.message
          : String(error);
    return {
      state: "unobserved",
      message: `${reason}. Select a valid ${check.viewed} receipt for ${frames}.`,
      evidence,
    };
  }
  const file: string = path.resolve(root, check.file);
  if (
    value.subject !== check.subject ||
    !(await sameReviewFile(path.resolve(root, value.file), file))
  )
    return pending("The observation addresses a different subject or video.");
  try {
    if ((await hashFile(file)) !== value.sha256)
      return {
        state: "stale",
        message: "The reviewer observed earlier bytes at this path.",
        evidence,
      };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return {
      state: "unobserved",
      message: `Restore or render ${check.file} before requesting review.`,
      evidence,
    };
  }
  if (
    value.viewed !== check.viewed ||
    value.observed === null ||
    value.observed.firstFrame > fromFrame ||
    value.observed.endFrame < endFrame ||
    value.reviewer === null ||
    value.decision === null ||
    (check.occurrence !== undefined &&
      (!value.cut.success ||
        value.cut.entry !== check.occurrence.entry ||
        value.cut.shot !== check.occurrence.shot))
  )
    return pending(
      `Record ${check.viewed} and a named decision for the current video over ${frames}.`,
    );
  const observation: NonNullable<IAutoMovieHostReviewObservation["observed"]> =
    value.observed;
  const { span } = REVIEW_ACTIVITIES[check.viewed];
  if (span === "frame" && endFrame - fromFrame !== 1)
    return pending(`A ${check.viewed} decision can cover only one frame.`);
  if (span === "interval") {
    // Frame selection can intersect a piece of a frame outside a reviewer’s
    // requested interval. Compare the actual reported span as well.
    const stride: number =
      (observation.end.ticks - observation.start.ticks) /
      (observation.endFrame - observation.firstFrame);
    const [numerator, denominator]: typeof observation.start.timeBase =
      observation.start.timeBase;
    function frameStart(frame: number): number {
      return (frame * stride * numerator) / denominator;
    }
    if (
      value.requested.to === null ||
      value.requested.from > frameStart(fromFrame) ||
      value.requested.to < frameStart(endFrame)
    )
      return pending(
        "The recorded continuous review covers only part of the required span.",
      );
  }
  return {
    state: REVIEW_DECISIONS[value.decision].passes ? "passed" : "failed",
    message: `Recorded ${value.viewed} ${value.decision} by ${value.reviewer}. ${value.note}`,
    evidence,
  };
}
