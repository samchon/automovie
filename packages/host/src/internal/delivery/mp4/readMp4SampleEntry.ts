import type { IMp4Box } from "./IMp4Box";
import type { IMp4SampleEntry } from "./IMp4SampleEntry";
import { readMp4Children } from "./readMp4Children";
import { readMp4Field } from "./readMp4Field";

/**
 * Read the first entry of an `stsd` box: the fixed fields its handler defines
 * and the boxes after them, whose bytes are kept without knowing the codec.
 *
 * @param description The `stsd` box.
 * @param handler The track's media handler, which decides the fixed fields.
 * @reference [ISO/IEC 14496-12](https://www.iso.org/standard/85596.html): visual and audio sample entry boxes
 * @reference [QuickTime File Format](https://developer.apple.com/documentation/quicktime-file-format/sound_sample_description_version_1): version 1 and 2 sound sample description extensions
 */
export function readMp4SampleEntry(
  movie: Buffer,
  description: IMp4Box,
  handler: string,
): IMp4SampleEntry {
  // `stsd` is a full box with an entry count before its sample entries.
  const entry: IMp4Box | undefined = readMp4Children(
    movie,
    readMp4Field(description, 8, 0),
    description.end,
  )[0];
  if (entry === undefined) throw new Error("the stsd box has no sample entry");

  // VisualSampleEntry: 8 bytes of SampleEntry, 16 of reserved and pre-defined
  // fields, then the coded width and height; its boxes follow 78 fixed bytes.
  if (handler === "vide")
    return {
      type: entry.type,
      raster: {
        width: movie.readUInt16BE(readMp4Field(entry, 24, 2)),
        height: movie.readUInt16BE(readMp4Field(entry, 26, 2)),
      },
      boxes: readBoxes(movie, entry, 78),
    };
  if (handler === "soun") {
    // AudioSampleEntry: 8 bytes of SampleEntry, 8 reserved, the channel count,
    // the sample size, two half-words and the 16.16 rate; its boxes follow 28
    // fixed bytes. QuickTime's versions 1 and 2 add 16 and 36 bytes. ISO also
    // has an entry version 1, without them, under an `stsd` of version 1.
    const quickTime: number =
      movie[readMp4Field(description, 0, 1)] === 0
        ? movie.readUInt16BE(readMp4Field(entry, 8, 2))
        : 0;
    return {
      type: entry.type,
      sound:
        quickTime === 2
          ? {
              channels: movie.readUInt32BE(readMp4Field(entry, 40, 4)),
              sampleRate: movie.readDoubleBE(readMp4Field(entry, 32, 8)),
            }
          : {
              channels: movie.readUInt16BE(readMp4Field(entry, 16, 2)),
              sampleRate:
                movie.readUInt32BE(readMp4Field(entry, 24, 4)) >>> 16,
            },
      boxes: readBoxes(
        movie,
        entry,
        quickTime === 1 ? 44 : quickTime === 2 ? 64 : 28,
      ),
    };
  }
  // The fields of another handler are its own; nothing here reads them.
  return { type: entry.type, boxes: [] };
}

function readBoxes(
  movie: Buffer,
  entry: IMp4Box,
  fixed: number,
): IMp4SampleEntry["boxes"] {
  const start: number = readMp4Field(entry, fixed, 0);
  // QuickTime may close the list with a 32-bit zero, which is no box.
  const closed: boolean =
    entry.end - start >= 4 && movie.readUInt32BE(entry.end - 4) === 0;
  try {
    return listBoxes(movie, start, entry.end);
  } catch (error) {
    if (!closed) throw error;
    return listBoxes(movie, start, entry.end - 4);
  }
}

function listBoxes(
  movie: Buffer,
  start: number,
  end: number,
): IMp4SampleEntry["boxes"] {
  return readMp4Children(movie, start, end).map(
    (box: IMp4Box): IMp4SampleEntry["boxes"][number] => ({
      type: box.type,
      data: movie.subarray(box.start, box.end),
    }),
  );
}
