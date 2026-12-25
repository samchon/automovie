import type { IMp4Box } from "./IMp4Box";
import { readMp4OnlyChild } from "./readMp4OnlyChild";

/**
 * Read the name of a track from the payload of a `name` box in the track's
 * `udta` container, decoded as UTF-8.
 *
 * User data is free-form, and QuickTime can end it with four zero bytes that
 * are not a box, so the boxes are walked only as far as whole headers go.
 *
 * @returns The name, or undefined when the track has none.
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
