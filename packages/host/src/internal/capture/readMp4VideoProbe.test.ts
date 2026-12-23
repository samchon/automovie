import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readMp4Movie } from "../delivery/mp4/readMp4Movie";
import { writeMp4Box } from "../test/mp4/writeMp4Box";
import { writeMp4Movie } from "../test/mp4/writeMp4Movie";
import { writeMp4Track } from "../test/mp4/writeMp4Track";
import { writeMp4Words } from "../test/mp4/writeMp4Words";
import { readMp4VideoProbe } from "./readMp4VideoProbe";

describe("readMp4VideoProbe", () => {
  const sound: Buffer = writeMp4Track({
    id: 1,
    handler: "soun",
    timescale: 48000,
    times: [[1, 1024]],
  });

  function read(...tracks: Buffer[]): ReturnType<typeof readMp4VideoProbe> {
    return readMp4VideoProbe(
      readMp4Movie({
        fileType: undefined,
        movie: writeMp4Movie(24000, ...tracks),
      }),
    );
  }

  /** An 8 by 8 pixel track with the given runs of count and duration. */
  function video(times: [number, number][]): Buffer {
    return writeMp4Track({
      id: 2,
      handler: "vide",
      timescale: 24000,
      times,
      entry: writeMp4Box(
        "avc1",
        Buffer.alloc(24),
        writeMp4Words((8 << 16) | 8),
        Buffer.alloc(50),
      ),
    });
  }

  test("reads the exact rate, length and any raster of the first video track", () => {
    assert.deepEqual(read(sound, video([[48, 1001]])), {
      streamIndex: 1,
      durationSeconds: (48 * 1001) / 24000,
      fps: 24000 / 1001,
      width: 8,
      height: 8,
    });
  });

  test("answers nothing without a video track or one rate", () => {
    assert.equal(read(sound), null);
    assert.equal(
      read(
        video([
          [2, 1001],
          [1, 2002],
        ]),
      ),
      null,
    );
  });
});
