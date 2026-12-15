import type { IDeliveryAudioScan } from "./IDeliveryAudioScan";
import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDeliveryAudioScan } from "./createDeliveryAudioScan";

const SILENCE: IAutoMovieDeliveryContentAudit.IThresholdsSilence = {
  minimumDuration: { ticks: 3, timeBase: [1, 16] },
  maximumAmplitude: 0.125,
};

describe("createDeliveryAudioScan", () => {
  test("reassembles split interleaved samples and measures only presented quiet frames", () => {
    const samples: number[] = [
      0, 0.25, 0.125, -0.125, 0, 0, 0.5, 0, 0, 0, 0, 0, 0.75, 0.75,
    ];
    const bytes: Buffer = Buffer.alloc(samples.length * 4);
    for (const [index, sample] of samples.entries())
      bytes.writeFloatLE(sample, index * 4);
    const scan: IDeliveryAudioScan = createDeliveryAudioScan(
      { channels: 2, sampleRate: 8 },
      SILENCE,
      6,
    );
    const boundaries: number[] = [0, 3, 11, 14, 27, bytes.length];
    for (let index: number = 1; index < boundaries.length; ++index)
      scan.push(bytes.subarray(boundaries[index - 1], boundaries[index]));
    // The requested 3/16 s is 1.5 frames at 8 Hz, so two are required.
    assert.deepEqual(scan.finish(), {
      sampleFrames: 7,
      valid: true,
      silent: [
        { start: 1, end: 3 },
        { start: 4, end: null },
      ],
    });
  });

  test("flags a partial float or a partial interleaved frame", () => {
    for (const bytes of [11, 12]) {
      const scan: IDeliveryAudioScan = createDeliveryAudioScan(
        { channels: 2, sampleRate: 8 },
        SILENCE,
        2,
      );
      scan.push(Buffer.alloc(bytes));
      assert.deepEqual(scan.finish(), {
        sampleFrames: 1,
        valid: false,
        silent: [],
      });
    }
  });
});
