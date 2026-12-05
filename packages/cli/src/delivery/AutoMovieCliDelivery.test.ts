import type { IAutoMovieProductionVideoProfile } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { writeDeliveryMp4Header } from "../../../../test/src/support/cli/writeDeliveryMp4Header";
import { decodeDelivery } from "../internal/delivery/decodeDelivery";
import { runDeliveryReferenceDecode } from "../internal/delivery/runDeliveryReferenceDecode";
import { AutoMovieCliDelivery } from "./AutoMovieCliDelivery";
import type { IAutoMovieCliDeliveryProbe } from "./IAutoMovieCliDeliveryProbe";

describe("AutoMovieCliDelivery.readProbe", () => {
  const srgb: IAutoMovieProductionVideoProfile["color"] = { primaries: 1, transfer: 13, matrix: 1, fullRange: true };
  // 241 frames at 24 fps on one 24-tick movie and track clock.
  const video = {
    timescale: 24,
    frames: 241,
    delta: 1,
    movieDuration: 241,
    width: 64,
    height: 48,
    colour: srgb,
  };

  async function withProbe(run: (probe: (bytes: Buffer) => Promise<IAutoMovieCliDeliveryProbe>) => Promise<void>): Promise<void> {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-probe-"));
    try {
      await run(async (bytes: Buffer) => {
        const file: string = path.join(root, "probe.mp4");
        await fs.writeFile(file, bytes);
        return AutoMovieCliDelivery.readProbe(file, srgb);
      });
    } finally {
      await fs.rm(root, { recursive: true });
    }
  }

  test("reads every picture fact of a conforming file from its own boxes", async () => {
    await withProbe(async (probe) => {
      const conforming = await probe(writeDeliveryMp4Header({ movieTimescale: 24, video }));
      assert.deepEqual(conforming.video, {
        kind: "video",
        container: "mp4",
        codec: "h264",
        width: 64,
        height: 48,
        runtimeSeconds: 241 / 24,
        frameCount: 241,
        fps: 24,
        frameRate: { numerator: 24, denominator: 1 },
        brands: { major: "isom", compatible: ["isom", "iso2", "avc1", "mp41"] },
        coded: { width: 64, height: 48 },
        trackDisplay: { width16_16: 64 * 65_536, height16_16: 48 * 65_536 },
        trackMatrix: [65_536, 0, 0, 0, 65_536, 0, 0, 0, 1_073_741_824],
        pixelAspect: { kind: "implicit-square" },
        presentation: { movieTimescale: 24, mediaTimescale: 24, movieDuration: 241, mediaDuration: 241, edits: [] },
        samples: { count: 241, duration: 1, timescale: 24, firstDts: 0, lastDts: 240, firstCts: 0, lastCts: 240 },
        color: {
          container: { kind: "nclx", ...srgb },
          resolved: { kind: "srgb", source: "container" },
        },
      });
      assert.equal(conforming.audio, null);
    });
  });

  test("reads an absent colour, a stored matrix, an edit, composition offsets and an explicit pixel aspect", async () => {
    await withProbe(async (probe) => {
      const absent = await probe(writeDeliveryMp4Header({ movieTimescale: 24, video: { ...video, colour: undefined } }));
      assert.deepEqual(absent.video.color, { container: { kind: "absent" }, resolved: { kind: "absent" } });
      // A 90-degree rotation.
      const rotation: number[] = [0, 65_536, 0, -65_536, 0, 0, 0, 0, 1_073_741_824];
      const rotated = await probe(writeDeliveryMp4Header({ movieTimescale: 24, video: { ...video, matrix: rotation } }));
      assert.deepEqual([...rotated.video.trackMatrix], rotation);
      const edited = await probe(
        writeDeliveryMp4Header({ movieTimescale: 24, video: { ...video, edit: { segment: 241, mediaTime: 1024 } } }),
      );
      assert.deepEqual(edited.video.presentation.edits, [
        { segmentDuration: 241, mediaTime: 1024, mediaRateInteger: 1, mediaRateFraction: 0 },
      ]);
      const delayed = await probe(
        writeDeliveryMp4Header({
          movieTimescale: 24,
          video: { ...video, aspect: [1, 1], offsets: Array.from({ length: 241 }, (): number => 1) },
        }),
      );
      assert.deepEqual(
        [delayed.video.samples.firstCts, delayed.video.samples.lastCts, delayed.video.pixelAspect],
        [1, 241, { kind: "explicit", hSpacing: 1, vSpacing: 1 }],
      );
    });
  });

  test("reads an AAC-LC stereo track with its priming edit and refuses a file without a movie box", async () => {
    await withProbe(async (probe) => {
      const sound = await probe(
        writeDeliveryMp4Header({
          movieTimescale: 24,
          video,
          timescale: 48_000,
          samples: [[472, 1024]],
          edit: { segment: 241, mediaTime: 1024 },
          aac: { objectType: 2, sampleRate: 48_000, channels: 2 },
        }),
      );
      assert.deepEqual(sound.audio, {
        kind: "audio",
        container: "mp4",
        codec: "mp4a.40.2",
        runtimeSeconds: 241 / 24,
        channels: 2,
        sampleRate: 48_000,
        sampleCount: 472,
        primingSamples: 1024,
        timebase: {
          movieTimescale: 24,
          mediaTimescale: 48_000,
          movieDuration: 241,
          mediaDuration: 472 * 1024,
          edits: [{ segmentDuration: 241, mediaTime: 1024, mediaRateInteger: 1, mediaRateFraction: 0 }],
        },
        sampleEntry: { codec: "mp4a", audioObjectType: 2, sampleRate: 48_000, channelCount: 2 },
      });
      await assert.rejects(probe(Buffer.from("not an mp4 file")));
    });
  });
});

describe("AutoMovieCliDelivery decoding", () => {
  test("delegates the delivery and reference decodes to their internal owners", async () => {
    const thresholds = {
      black: { minimumDuration: { ticks: 1, timeBase: [1, 10] as [number, number] }, minimumPictureRatio: 0.98, maximumPixelThreshold: 0.1 },
      frozen: { minimumDuration: { ticks: 1, timeBase: [1, 10] as [number, number] }, maximumMeanDifference: 0.001 },
      silence: { minimumDuration: { ticks: 1, timeBase: [1, 10] as [number, number] }, maximumAmplitude: 0.05 },
    };
    const expected = { frameCount: 1, frameRate: [1, 1] as const };
    const refuse = async (): Promise<string> => {
      throw new Error("No decoder");
    };
    assert.deepEqual(
      await AutoMovieCliDelivery.decode("ffmpeg", "film.mp4", expected, thresholds, refuse),
      await decodeDelivery("ffmpeg", "film.mp4", expected, thresholds, refuse),
    );
    const encoder: string[] = ["-framerate", "1", "-i", "frame_%05d.png", "film.mp4"];
    assert.deepEqual(
      await AutoMovieCliDelivery.referenceDecode("ffmpeg", encoder, expected, thresholds, refuse),
      await runDeliveryReferenceDecode("ffmpeg", encoder, expected, thresholds, refuse),
    );
  });
});
