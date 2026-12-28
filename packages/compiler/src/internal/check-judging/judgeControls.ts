import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieControlRecord } from "@automovie/interface";

import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";
import { digestText } from "../motion-archive/digestText";
import type { IControlsProps } from "./IControlsProps";

/**
 * Judge whether a control record belongs to a movie and lists every frame of the required passes.
 *
 * The record is parsed JSON of any shape, so each member is tested before it is used.
 */
export function judgeControls(
  { subject, sha256, expected, frames, controls, passes }: IControlsProps,
): AutoMovieCompilerCheckJudging.IVerdict {
  const names: string = passes.join(", ");
  function tell(
    state: AutoMovieCompilerCheckJudging.IVerdict["state"],
    message: string,
  ): AutoMovieCompilerCheckJudging.IVerdict {
    return { state, message, evidence: controls.file };
  }
  if (!controls.found)
    return tell(
      "unobserved",
      `Restore the control record for ${names} at ${controls.file}.`,
    );
  const record: IAutoMovieControlRecord | null =
    controls.value as IAutoMovieControlRecord | null;
  if (
    record === null ||
    typeof record.film !== "string" ||
    !AutoMovieGeometryPicture.isRawSha256(record.filmSha256)
  )
    return tell(
      "unobserved",
      `Render ${names} to record the subject and film digest.`,
    );
  if (record.film !== subject || record.filmSha256 !== sha256)
    return tell("stale", "The control record is bound to a different film.");
  if (!matchesClock(record.clock, expected))
    return tell(
      "unobserved",
      `Render ${names} with a control record matching the movie frame count and rate.`,
    );
  const channels: readonly IAutoMovieControlRecord.IChannel[] = Array.isArray(
    record.channels,
  )
    ? record.channels
    : [];
  const incomplete: string[] = passes.filter((pass: string): boolean => {
    const matches: IAutoMovieControlRecord.IChannel[] = channels.filter(
      (channel: IAutoMovieControlRecord.IChannel): boolean =>
        channel?.pass === pass,
    );
    return matches.length !== 1 || !listsEveryFrame(matches[0]!, frames);
  });
  if (incomplete.length !== 0)
    return tell(
      "unobserved",
      `Render a complete control record for ${incomplete.join(", ")}.`,
    );
  return tell(
    "passed",
    `The control record for ${names} matches at ${controls.file}. Use its frame digests to verify the image files for transfer.`,
  );
}

function matchesClock(
  clock: IAutoMovieControlRecord.IClock | null | undefined,
  { frameCount, frameRate }: IControlsProps["expected"],
): boolean {
  const rate: IAutoMovieControlRecord.IClock["frameRate"] | undefined =
    clock?.frameRate;
  return (
    Number.isSafeInteger(frameCount) &&
    frameCount > 0 &&
    clock?.frameCount === frameCount &&
    Array.isArray(rate) &&
    rate.length === 2 &&
    frameRate.length === 2 &&
    frameRate.every(
      (term: number, index: number): boolean =>
        Number.isSafeInteger(term) && term > 0 && rate[index] === term,
    )
  );
}

/** Whether a channel lists the frames of the movie in order, with the digest of that list. */
function listsEveryFrame(
  channel: IAutoMovieControlRecord.IChannel,
  frames: IControlsProps["frames"],
): boolean {
  return (
    channel.frameCount === frames.length &&
    Array.isArray(channel.frames) &&
    channel.frames.length === frames.length &&
    channel.convention?.pass === channel.pass &&
    typeof channel.inputPattern === "string" &&
    channel.inputPattern.trim() !== "" &&
    channel.frames.every(
      (frame: IAutoMovieControlRecord.IFrame, index: number): boolean =>
        frame?.index === index &&
        frame.seconds === frames[index]!.seconds &&
        AutoMovieGeometryPicture.isRawSha256(frame.sha256),
    ) &&
    digestText(
      channel.frames
        .map((frame: IAutoMovieControlRecord.IFrame): string => `${frame.sha256}\n`)
        .join(""),
    ) === `sha256:${channel.sequenceSha256}`
  );
}
