import type { IMp4Box } from "./IMp4Box";
import { readMp4OnlyChild } from "./readMp4OnlyChild";

/**
 * Read the name of a track, which FFmpeg writes from the `title` of its stream:
 * the whole payload of a `name` box in the track's `udta`, as UTF-8.
 *
 * User data is free, and QuickTime can end it with four zero bytes that are no
 * box, so the boxes are walked only as far as whole headers go.
 *
 * @returns The name, or undefined when the track has none.
 * @reference FFmpeg, `mov_write_track_udta_tag` and `mov_write_track_metadata` in `libavformat/movenc.c` at n7.1 (LGPL-2.1-or-later): the title of a stream is the `name` of its track. https://github.com/FFmpeg/FFmpeg
 */
export function readMp4TrackName(
  movie: Buffer,
  track: IMp4Box,
): string | undefined {
  const data: IMp4Box | undefined = readMp4OnlyChild(
    movie,
    track,
    "udta",
    true,
  );
  if (data === undefined) return undefined;
  for (let at: number = data.start; at + 8 <= data.end; ) {
    const size: number = movie.readUInt32BE(at);
    if (size < 8 || at + size > data.end) return undefined;
    if (movie.toString("latin1", at + 4, at + 8) === "name" && size > 8)
      return movie.toString("utf8", at + 8, at + size);
    at += size;
  }
  return undefined;
}
