import type { IMp4Edit } from "./IMp4Edit";
import type { IMp4Presentation } from "./IMp4Presentation";
import type { IMp4PresentationSegment } from "./IMp4PresentationSegment";
import type { IMp4Track } from "./IMp4Track";

/**
 * Walk a track's edit list in order and place each edit where the one before
 * it ends.
 *
 * An edit with a media time of -1 presents nothing for its length. Any other
 * presents the media from its media time. An edit's length counts the coarser
 * movie ticks, so one that ends within a movie tick of the media's end, or past
 * it, ends there: 2133.33 ms is written as 2133 ms. A track without edits
 * presents its whole media.
 *
 * An edit at a rate other than 1 lasts as long as it states, and its rate is
 * reported for the caller to judge.
 *
 * @param movieTimescale Movie ticks per second.
 * @throws For a media time below -1.
 * @reference [ISO/IEC 14496-12](https://www.iso.org/standard/85596.html): edit list box presentation timeline
 */
export function presentMp4Track(
  movieTimescale: number,
  track: Pick<IMp4Track, "timescale" | "edits"> & {
    samples: Pick<IMp4Track["samples"], "duration">;
  },
): IMp4Presentation {
  const movieScale: bigint = BigInt(movieTimescale);
  const mediaScale: bigint = BigInt(track.timescale);
  const mediaEnd: bigint = BigInt(track.samples.duration) * movieScale;
  const segments: IMp4PresentationSegment[] = [];
  let start: bigint = 0n;
  function place(
    duration: bigint,
    mediaTime: bigint | null,
    rate: number,
  ): void {
    segments.push({ start, duration, mediaTime, rate });
    start += duration;
  }

  if (track.edits.length === 0) place(mediaEnd, 0n, 1);
  for (const edit of track.edits) {
    const length: bigint = edit.segmentDuration * mediaScale;
    const rate: number = readRate(edit);
    if (edit.mediaTime === -1n) {
      place(length, null, rate);
      continue;
    }
    if (edit.mediaTime < 0n)
      throw new Error(`an edit starts at the media time ${edit.mediaTime}`);
    const mediaTime: bigint = edit.mediaTime * movieScale;
    // One movie tick is `mediaScale` ticks of the common clock.
    const available: bigint = mediaEnd > mediaTime ? mediaEnd - mediaTime : 0n;
    place(
      rate === 1 && available - length < mediaScale ? available : length,
      mediaTime,
      rate,
    );
  }
  const shown: IMp4PresentationSegment[] = segments.filter(
    (segment: IMp4PresentationSegment): boolean => segment.mediaTime !== null,
  );
  return {
    scale: movieScale * mediaScale,
    duration: start,
    media: shown.reduce(
      (sum: bigint, segment: IMp4PresentationSegment): bigint =>
        sum + segment.duration,
      0n,
    ),
    priming: shown[0]?.mediaTime ?? 0n,
    segments,
  };
}

/** The 16.16 rate as a number; its fraction is stored as a signed half-word. */
function readRate(edit: IMp4Edit): number {
  return edit.mediaRateInteger + (edit.mediaRateFraction & 0xffff) / 65_536;
}
