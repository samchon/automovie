import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { writeMp4Box } from "../../test/mp4/writeMp4Box";
import { writeMp4Movie } from "../../test/mp4/writeMp4Movie";
import { writeMp4Track } from "../../test/mp4/writeMp4Track";
import { writeMp4Words } from "../../test/mp4/writeMp4Words";
import type { IMp4Movie } from "./IMp4Movie";
import type { IMp4Track } from "./IMp4Track";
import { readMp4Movie } from "./readMp4Movie";

describe("readMp4Movie", () => {
  test("lists every track with its language and codec, whatever the codec is", () => {
    const configuration: Buffer = Buffer.from([1, 2, 3]);
    const movie: IMp4Movie = read(
      writeMp4Track({
        id: 1,
        handler: "vide",
        timescale: 24,
        times: [[2, 1]],
        entry: writeMp4Box(
          "hvc1",
          Buffer.alloc(24),
          writeMp4Words((3840 << 16) | 2160),
          Buffer.alloc(50),
          writeMp4Box("hvcC", configuration),
        ),
      }),
      sound({ id: 2, language: "eng" }),
      sound({ id: 3, language: "kor" }),
    );
    assert.deepEqual(
      movie.tracks.map(({ id, handler, language, entry }: IMp4Track) => [
        id, handler, language, entry.type,
      ]),
      [
        [1, "vide", "und", "hvc1"],
        [2, "soun", "eng", "none"],
        [3, "soun", "kor", "none"],
      ],
    );
    assert.deepEqual(movie.tracks[0]!.entry.raster, { width: 3840, height: 2160 });
    assert.deepEqual(movie.tracks[0]!.entry.boxes, [
      { type: "hvcC", data: configuration },
    ]);
  });

  test("reads the name of a track from its user data, and none from other data", () => {
    const movie: IMp4Movie = read(
      sound({ name: "해설" }),
      sound({}),
      // QuickTime can close user data with four zero bytes.
      sound({ data: Buffer.concat([writeMp4Box("cprt", Buffer.alloc(4)), Buffer.alloc(4)]) }),
    );
    assert.deepEqual(
      movie.tracks.map(({ name }: IMp4Track): string | undefined => name),
      ["해설", undefined, undefined],
    );
  });

  test("reads the brands, and the edits in order", () => {
    const movie: IMp4Movie = readMp4Movie({
      fileType: Buffer.from("qt  \0\0\0\0isommp42", "latin1"),
      movie: writeMp4Movie(600, sound({ edits: [[300, -1], [900, 2048, 0]] })),
    });
    assert.equal(movie.timescale, 600);
    assert.deepEqual(movie.brands, { major: "qt  ", compatible: ["isom", "mp42"] });
    assert.deepEqual(movie.tracks[0]!.edits, [
      { segmentDuration: 300n, mediaTime: -1n, mediaRateInteger: 1, mediaRateFraction: 0 },
      { segmentDuration: 900n, mediaTime: 2048n, mediaRateInteger: 0, mediaRateFraction: 0 },
    ]);
  });

  test("decodes the header of each box once, however many of its fields are read", () => {
    const track: Buffer = sound({ name: "해설", edits: [[300, 0]] });
    const movie: Buffer = writeMp4Movie(1000, track, track);
    // A box is decoded by a view that begins at it, so its place is the view's.
    const views = vi.spyOn(Buffer.prototype, "subarray");
    let places: number[];
    try {
      assert.equal(readMp4Movie({ fileType: undefined, movie }).tracks.length, 2);
      places = views.mock.calls.flatMap((range, index: number): number[] => {
        const [start, end] = range.map(Number) as [number, number];
        return views.mock.contexts[index] === movie && end - start <= 16
          ? [start]
          : [];
      });
    } finally {
      views.mockRestore();
    }
    // The two tracks alone hold their header, media, name and edits each.
    assert.ok(places.length > 8, `${places.length} boxes`);
    assert.deepEqual(places, [...new Set(places)]);
  });

  test("refuses a file without a movie box and a fragmented file by name", () => {
    assert.throws(
      (): IMp4Movie => readMp4Movie({ fileType: undefined, movie: undefined }),
      /no moov box/u,
    );
    assert.throws((): IMp4Movie => read(writeMp4Box("mvex")), /fragmented.*moof/u);
  });
});

function read(...boxes: Buffer[]): IMp4Movie {
  return readMp4Movie({
    fileType: undefined,
    movie: writeMp4Movie(1000, ...boxes),
  });
}

function sound(
  props: Omit<Parameters<typeof writeMp4Track>[0], "handler" | "timescale" | "times">,
): Buffer {
  return writeMp4Track({
    handler: "soun",
    timescale: 48_000,
    times: [[4, 1024]],
    ...props,
  });
}
