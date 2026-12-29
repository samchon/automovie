import type { DeliveryLoudnessMeter } from "./DeliveryLoudnessMeter";
import type { IDeliveryAudioMeasurement } from "./IDeliveryAudioMeasurement";
import type { IDeliveryAudioScan } from "./IDeliveryAudioScan";
import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieLoudnessMeter,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDeliveryAudioScan } from "./createDeliveryAudioScan";

const SILENCE: IAutoMovieDeliveryContentAudit.IThresholdsSilence = {
  minimumDuration: { ticks: 3, timeBase: [1, 16] },
  maximumAmplitude: 0.125,
};

describe("createDeliveryAudioScan", () => {
  test.each([8, 16])("reads %i three-channel frames in whole chunks and rejects every short tail", (frames) => {
    const samples = new Float32Array(frames * 3);
    samples[2] = 0.75;
    samples[samples.length - 1] = -0.5;
    const bytes = Buffer.from(samples.buffer);
    for (const tail of [0, 1, 4, 11]) {
      const end = bytes.length - tail;
      for (let split = 0; split <= end; ++split) {
        const heard: number[] = [];
        let pushes = 0;
        const scan = createDeliveryAudioScan(
          { channels: 3, sampleRate: 8, layout: "2.1" }, SILENCE, frames,
          () => ({
            push(chunk) {
              assert.equal(chunk.length % 3, 0);
              heard.push(...Array.from(chunk));
              ++pushes;
            },
            measure: () => ({ integratedLufs: -18, truePeakDbtp: -3, sampleFrames: heard.length / 3 }),
          }),
        );
        scan.push(bytes.subarray(0, split));
        scan.push(bytes.subarray(split, end));
        const full = tail === 0 ? frames : frames - 1;
        assert.deepEqual(heard, [...samples.subarray(0, full * 3)]);
        assert.ok(pushes <= (split === 0 || split === end ? 1 : 3));
        assert.deepEqual(scan.finish(), {
          sampleFrames: full, valid: tail === 0,
          silent: [{ start: 1, end: tail === 0 ? frames - 1 : null }],
          loudness: { integratedLufs: -18, truePeakDbtp: -3 },
        });
      }
    }
  });

  test("Share compatible media reads while preserving silence decisions at every byte split", () => {
    for (const frames of [8, 16]) {
      const samples = new Float32Array(2 * frames);
      samples[1] = 0.5;
      samples[samples.length - 2] = -0.5;
      const bytes = Buffer.from(samples.buffer);
      for (let i = 0; i <= bytes.length; ++i) {
        const heard: number[] = [];
        const scan = createDeliveryAudioScan(
          { channels: 2, sampleRate: 8, layout: "stereo" }, SILENCE, frames,
          () => ({
            push: (chunk) => { heard.push(...Array.from(chunk)); },
            measure: () => ({ integratedLufs: -12, truePeakDbtp: -6, sampleFrames: frames }),
          }),
        );
        scan.push(bytes.subarray(0, i));
        scan.push(bytes.subarray(i));
        assert.deepEqual(scan.finish(), {
          sampleFrames: frames, valid: true, silent: [{ start: 1, end: frames - 1 }],
          loudness: { integratedLufs: -12, truePeakDbtp: -6 },
        });
        assert.deepEqual(heard, [...samples]);
      }
    }
  });

  test("reassembles split interleaved samples and measures only presented quiet frames", () => {
    const samples: number[] = [
      0, 0.25, 0.125, -0.125, 0, 0, 0.5, 0, 0, 0, 0, 0, 0.75, 0.75,
    ];
    const bytes: Buffer = Buffer.alloc(samples.length * 4);
    for (const [index, sample] of samples.entries())
      bytes.writeFloatLE(sample, index * 4);
    const scan: IDeliveryAudioScan = createDeliveryAudioScan(
      { channels: 2, sampleRate: 8, layout: "stereo" },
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

  test("gives the meter the loudspeakers and the rate of the decoded sound", () => {
    const asked: Parameters<DeliveryLoudnessMeter>[] = [];
    const heard: number[] = [];
    const meter: DeliveryLoudnessMeter = (...props: Parameters<DeliveryLoudnessMeter>): IAutoMovieLoudnessMeter => {
      asked.push(props);
      return {
        push: (samples: ArrayLike<number>): void => { heard.push(...Array.from(samples)); },
        measure: (): IAutoMovieLoudnessMeter.IMeasurement => ({ integratedLufs: -20, truePeakDbtp: -3, sampleFrames: 1 }),
      };
    };
    function finish(layout: string, channels: number): IDeliveryAudioMeasurement {
      const scan: IDeliveryAudioScan = createDeliveryAudioScan({ channels, sampleRate: 44_100, layout }, SILENCE, 1, meter);
      const bytes: Buffer = Buffer.alloc(channels * 8);
      for (let index: number = 0; index < channels * 2; ++index) bytes.writeFloatLE(index / 32, index * 4);
      scan.push(bytes);
      return scan.finish();
    }
    // The second frame is padding, so the meter hears only the three samples of the first.
    assert.deepEqual(finish("2.1", 3).loudness, { integratedLufs: -20, truePeakDbtp: -3 });
    assert.deepEqual(heard, [0, 1 / 32, 2 / 32]);
    assert.ok(finish("2 channels", 2).loudness);
    assert.deepEqual(asked, [
      [
        [
          { label: "FL", azimuthDegrees: 30 },
          { label: "FR", azimuthDegrees: -30 },
          { label: "LFE", azimuthDegrees: 0, lowFrequencyEffects: true },
        ],
        44_100,
      ],
      [2, 44_100],
    ]);
    const unknown: IDeliveryAudioMeasurement = finish("6 channels", 6);
    assert.equal(unknown.loudness, undefined);
    assert.match(unknown.unmeasured!, /"6 channels"/u);
    assert.equal(asked.length, 2);
  });

  test("gives the meter whole frames where the chunk holds them", () => {
    const heard: number[][] = [];
    const samples = Float32Array.from({ length: 12 }, (_, i) => i / 16);
    const original = [...samples];
    const scan: IDeliveryAudioScan = createDeliveryAudioScan(
      { channels: 2, sampleRate: 8, layout: "stereo" },
      SILENCE,
      8,
      () => ({
        push: (chunk: ArrayLike<number>): void => {
          assert.ok(chunk instanceof Float32Array);
          assert.notEqual(chunk.buffer, samples.buffer);
          heard.push([...chunk]);
          chunk.fill(0);
        },
        measure: () => ({ integratedLufs: -20, truePeakDbtp: -3, sampleFrames: 6 }),
      }),
    );
    // Five samples and then seven: the third frame lies in both chunks.
    const first: Buffer = Buffer.from(samples.buffer, 0, 20);
    const second: Buffer = Buffer.from(samples.buffer, 20);
    scan.push(first);
    scan.push(second);
    assert.deepEqual(heard, [original.slice(0, 4), original.slice(4, 6), original.slice(6)]);
    assert.deepEqual([...samples], original);
    assert.deepEqual(scan.finish(), {
      sampleFrames: 6, valid: true, silent: [],
      loudness: { integratedLufs: -20, truePeakDbtp: -3 },
    });
  });

  test("flags a partial float or a partial interleaved frame", () => {
    for (const bytes of [11, 12]) {
      const scan: IDeliveryAudioScan = createDeliveryAudioScan(
        { channels: 2, sampleRate: 8, layout: "stereo" },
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
