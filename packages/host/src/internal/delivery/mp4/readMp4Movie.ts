import type { IMp4Box } from "./IMp4Box";
import type { IMp4File } from "./IMp4File";
import type { IMp4Movie } from "./IMp4Movie";
import type { IMp4Track } from "./IMp4Track";
import type { IMp4TrackClock } from "./IMp4TrackClock";
import { readMp4Children } from "./readMp4Children";
import { readMp4Field } from "./readMp4Field";
import { readMp4OnlyChild } from "./readMp4OnlyChild";
import { readMp4SampleEntry } from "./readMp4SampleEntry";
import { readMp4SampleTable } from "./readMp4SampleTable";
import { readMp4TrackClock } from "./readMp4TrackClock";
import { readMp4TrackEdits } from "./readMp4TrackEdits";
import { readMp4TrackName } from "./readMp4TrackName";
import { toSafeMp4Number } from "./toSafeMp4Number";

/**
 * Turn a file's `ftyp` and `moov` payloads into plain data, as ISO/IEC
 * 14496-12 lays them out. Every track is read, whatever its kind or codec; what
 * a delivery accepts is decided by the checks that read this data.
 *
 * @throws Naming the box when a mandatory one is missing, repeated or damaged,
 *   and for a fragmented file, whose samples lie in `moof` boxes instead of
 *   the tables read here.
 * @reference [ISO/IEC 14496-12](https://www.iso.org/standard/85596.html): ISO base media movie box layout
 */
export function readMp4Movie(file: IMp4File): IMp4Movie {
  if (file.readings) return file.readings.movie();
  const { fileType, movie } = file;
  if (movie === undefined) throw new Error("the file has no moov box");
  const root: IMp4Box = { type: "moov", start: 0, end: movie.length };
  if (readMp4OnlyChild(movie, root, "mvex", true) !== undefined)
    throw new Error(
      "the file is fragmented: its samples lie in moof boxes, not in the movie box",
    );
  const compatible: string[] = [];
  if (fileType !== undefined)
    for (let at: number = 8; at + 4 <= fileType.length; at += 4)
      compatible.push(fileType.toString("latin1", at, at + 4));
  return {
    brands: {
      major: fileType === undefined ? "" : fileType.toString("latin1", 0, 4),
      compatible,
    },
    timescale: readMp4TrackClock(movie, readMp4OnlyChild(movie, root, "mvhd"))
      .timescale,
    tracks: readMp4Children(movie, root.start, root.end)
      .filter((box: IMp4Box): boolean => box.type === "trak")
      .map((box: IMp4Box): IMp4Track => readTrack(movie, box)),
  };
}

function readTrack(movie: Buffer, track: IMp4Box): IMp4Track {
  const header: IMp4Box = readMp4OnlyChild(movie, track, "tkhd");
  const media: IMp4Box = readMp4OnlyChild(movie, track, "mdia");
  const mediaHeader: IMp4Box = readMp4OnlyChild(movie, media, "mdhd");
  const handlerBox: IMp4Box = readMp4OnlyChild(movie, media, "hdlr");
  const handlerAt: number = readMp4Field(handlerBox, 8, 4);
  const handler: string = movie.toString("latin1", handlerAt, handlerAt + 4);
  const table: IMp4Box = readMp4OnlyChild(
    movie,
    readMp4OnlyChild(movie, media, "minf"),
    "stbl",
  );
  table.children = readMp4Children(movie, table.start, table.end);
  const clock: IMp4TrackClock = readMp4TrackClock(movie, mediaHeader);

  // tkhd: the matrix follows the duration, two reserved words, layer, alternate
  // group, volume and a reserved half-word; width and height follow it.
  const wide: boolean = movie[readMp4Field(header, 0, 1)] === 1;
  const matrixAt: number = readMp4Field(header, wide ? 52 : 40, 44);
  const name: string | undefined = readMp4TrackName(movie, track);
  return {
    id: movie.readUInt32BE(readMp4Field(header, wide ? 20 : 12, 4)),
    handler,
    language: readLanguage(movie, mediaHeader),
    ...(name === undefined ? {} : { name }),
    timescale: clock.timescale,
    mediaDuration: toSafeMp4Number(clock.duration),
    movieDuration: toSafeMp4Number(readMp4TrackClock(movie, header).duration),
    display: {
      width16_16: movie.readUInt32BE(matrixAt + 36),
      height16_16: movie.readUInt32BE(matrixAt + 40),
    },
    matrix: Array.from({ length: 9 }, (_: unknown, index: number): number =>
      movie.readInt32BE(matrixAt + index * 4),
    ),
    edits: readMp4TrackEdits(movie, track),
    entry: readMp4SampleEntry(
      movie,
      readMp4OnlyChild(movie, table, "stsd"),
      handler,
    ),
    samples: readMp4SampleTable(movie, table),
  };
}

/**
 * The media header's language: three letters of five bits, each counted from
 * 0x60. QuickTime stores its own small numbers in the same field, and those
 * name no ISO 639-2 code.
 */
function readLanguage(movie: Buffer, header: IMp4Box): string {
  const wide: boolean = movie[readMp4Field(header, 0, 1)] === 1;
  const packed: number = movie.readUInt16BE(
    readMp4Field(header, wide ? 32 : 20, 2),
  );
  const letters: number[] = [10, 5, 0].map(
    (shift: number): number => (packed >>> shift) & 0x1f,
  );
  return letters.every((letter: number): boolean => letter >= 1 && letter <= 26)
    ? String.fromCharCode(
        ...letters.map((letter: number): number => letter + 0x60),
      )
    : "und";
}
