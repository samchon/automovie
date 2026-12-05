import type { IAutoMovieProductionVideoProfile } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IReadDeliveryProbeResult } from "./IReadDeliveryProbeResult";
import { readMp4DeliveryProbe } from "./readMp4DeliveryProbe";

const SRGB: IAutoMovieProductionVideoProfile["color"] = {
  primaries: 1,
  transfer: 13,
  matrix: 1,
  fullRange: true,
};

describe("readMp4DeliveryProbe", () => {
  test("reads picture timing, coded raster and container colour from separate boxes", () => {
    const fileType: Buffer = Buffer.from("69736f6d0000020069736f6d61766331", "hex");
    const result: IReadDeliveryProbeResult = readMp4DeliveryProbe(
      { fileType, movie: movie(video("avc1")) },
      SRGB,
    );
    assert.equal(result.audio, null);
    assert.deepEqual(result.video.brands, {
      major: "isom",
      compatible: ["isom", "avc1"],
    });
    assert.deepEqual(result.video.coded, { width: 1280, height: 720 });
    assert.deepEqual(result.video.trackDisplay, {
      width16_16: 125_829_120,
      height16_16: 70_778_880,
    });
    assert.deepEqual(result.video.pixelAspect, {
      kind: "explicit",
      hSpacing: 8,
      vSpacing: 9,
    });
    assert.deepEqual(result.video.frameRate, { numerator: 24_000, denominator: 1001 });
    assert.equal(result.video.frameCount, 2);
    assert.deepEqual(result.video.presentation, {
      movieTimescale: 1000,
      mediaTimescale: 24_000,
      movieDuration: 83,
      mediaDuration: 2002,
      edits: [],
    });
    assert.deepEqual(result.video.color, {
      container: { kind: "nclx", primaries: 1, transfer: 13, matrix: 1, fullRange: true },
      resolved: { kind: "srgb", source: "container" },
    });
  });

  test("refuses a missing movie, ambiguous video tracks and a foreign sample entry", () => {
    const named: Buffer = video("avc1");
    const cases: readonly [Buffer | undefined, RegExp][] = [
      [undefined, /no moov box/u],
      [movie(), /0 video tracks/u],
      [movie(named, named), /2 video tracks/u],
      [movie(video("hev1")), /video sample entry is hev1/u],
    ];
    for (const [metadata, reason] of cases)
      assert.throws(
        () => readMp4DeliveryProbe({ fileType: undefined, movie: metadata }, SRGB),
        reason,
      );
  });
});

function movie(...tracks: Buffer[]): Buffer {
  return Buffer.concat([boxed("mvhd", clock(1000, 83)), ...tracks]);
}

function clock(timescale: number, duration: number): Buffer {
  const data: Buffer = Buffer.alloc(20);
  data.writeUInt32BE(timescale, 12);
  data.writeUInt32BE(duration, 16);
  return data;
}

function video(sampleType: string): Buffer {
  const track: Buffer = Buffer.alloc(84);
  track.writeUInt32BE(83, 20);
  track.writeInt32BE(65_536, 40);
  track.writeInt32BE(65_536, 56);
  track.writeInt32BE(1_073_741_824, 72);
  track.writeUInt32BE(1920 << 16, 76);
  track.writeUInt32BE(1080 << 16, 80);

  const sample: Buffer = Buffer.alloc(78);
  sample.writeUInt16BE(1280, 24);
  sample.writeUInt16BE(720, 26);
  const description: Buffer = boxed(
    "stsd",
    Buffer.concat([
      Buffer.from("0000000000000001", "hex"),
      boxed(
        sampleType,
        Buffer.concat([
          sample,
          boxed("pasp", Buffer.from("0000000800000009", "hex")),
          boxed("colr", Buffer.from("6e636c780001000d000180", "hex")),
        ]),
      ),
    ]),
  );
  const timing: Buffer = boxed(
    "stts",
    Buffer.from("000000000000000100000002000003e9", "hex"),
  );
  const media: Buffer = boxed(
    "mdia",
    Buffer.concat([
      boxed("mdhd", clock(24_000, 2002)),
      boxed("hdlr", Buffer.from("000000000000000076696465", "hex")),
      boxed("minf", boxed("stbl", Buffer.concat([description, timing]))),
    ]),
  );
  return boxed("trak", Buffer.concat([boxed("tkhd", track), media]));
}

function boxed(type: string, bytes: Buffer): Buffer {
  const header: Buffer = Buffer.alloc(8);
  header.writeUInt32BE(header.length + bytes.length, 0);
  header.write(type, 4, "ascii");
  return Buffer.concat([header, bytes]);
}
