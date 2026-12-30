import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieControlRecord } from "@automovie/interface";

import type { AutoMovieFilmCheckJudging } from "../../services/AutoMovieFilmCheckJudging";

/**
 * Judge whether a control record belongs to a movie and lists every frame of
 * the required passes.
 *
 * The record is parsed JSON of any shape, so each member is tested before it is
 * used.
 */
export function judgeControls({
  subject,
  sha256,
  expected,
  frames,
  controls,
  passes,
}: AutoMovieFilmCheckJudging.IControlsProps): AutoMovieFilmCheckJudging.IVerdict {
  const names: string = passes.join(", ");
  function tell(
    state: AutoMovieFilmCheckJudging.IVerdict["state"],
    message: string,
  ): AutoMovieFilmCheckJudging.IVerdict {
    return { state, message, evidence: controls.file };
  }
  if (!controls.found)
    return tell(
      "unobserved",
      `Restore the control record for ${names} at ${controls.file}.`,
    );
  const record: IAutoMovieControlRecord | null =
    controls.value !== null && typeof controls.value === "object"
      ? (controls.value as IAutoMovieControlRecord)
      : null;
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
  const requested: ReadonlySet<string> = new Set(passes);
  const byPass: Map<string, IAutoMovieControlRecord.IChannel | null> =
    new Map();
  for (let index: number = 0; index < channels.length; ++index) {
    const channel: IAutoMovieControlRecord.IChannel | undefined =
      channels[index];
    if (channel === null || typeof channel !== "object") continue;
    const pass: unknown = channel.pass;
    if (typeof pass !== "string" || !requested.has(pass)) continue;
    byPass.set(pass, byPass.has(pass) ? null : channel);
  }
  const incomplete: string[] = [];
  for (const pass of passes) {
    const channel: IAutoMovieControlRecord.IChannel | null | undefined =
      byPass.get(pass);
    if (
      channel === undefined ||
      channel === null ||
      !listsEveryFrame(channel, frames)
    )
      incomplete.push(pass);
  }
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
  { frameCount, frameRate }: AutoMovieFilmCheckJudging.IControlsProps["expected"],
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
  frames: AutoMovieFilmCheckJudging.IControlsProps["frames"],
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
        frame !== null &&
        typeof frame === "object" &&
        frame.index === index &&
        frame.seconds === frames[index]!.seconds &&
        AutoMovieGeometryPicture.isRawSha256(frame.sha256),
    ) &&
    AutoMovieGeometryPicture.digestAutoMovieBytes(
      new Uint8Array(
        AutoMovieGeometryPicture.utf8Bytes(
          channel.frames
            .map(
              (frame: IAutoMovieControlRecord.IFrame): string =>
                `${frame.sha256}\n`,
            )
            .join(""),
        ),
      ),
    ) === `sha256:${channel.sequenceSha256}`
  );
}
