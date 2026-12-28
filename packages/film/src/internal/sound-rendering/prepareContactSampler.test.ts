import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type { IAutoMovieRandom } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IProductionContactVoice } from "../contact-foley/IProductionContactVoice";
import { prepareContactSampler } from "./prepareContactSampler";
import { seededNoise } from "./seededNoise";

const RATE: number = 48_000;

function countingStream(): { readonly stream: IAutoMovieRandom; count: () => number } {
  const base: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom("contact-test");
  let reads: number = 0;
  const stream: IAutoMovieRandom = {
    ...base,
    float(index: number): number {
      ++reads;
      return base.float(index);
    },
  };
  return { stream, count: () => reads };
}

describe("prepareContactSampler", (): void => {
  test("retires decayed burst and fast modes while staying within half a 16-bit PCM step of full modal sum", (): void => {
    const voice: IProductionContactVoice = {
      burstSeconds: 0.0002,
      level: 1,
      seconds: 1,
      modes: [
        { hz: 420, decaySeconds: 0.5, gain: 0.6 },
        { hz: 4200, decaySeconds: 0.002, gain: 0.3 },
        { hz: 9800, decaySeconds: 0.001, gain: 0.1 },
      ],
    };
    const pulse: Float64Array = Float64Array.of(1);
    const counted = countingStream();
    const refStream = countingStream();
    const sample = prepareContactSampler(voice, RATE, counted.stream, pulse);

    const length: number = 24_000;
    let maxDiff: number = 0;
    for (let i: number = 0; i < length; ++i) {
      const actual: number = sample(i);
      const t: number = i / RATE;
      let expected: number =
        seededNoise(refStream.stream, i) *
        CONTACT_MODES.noiseShare *
        Math.exp(-t / voice.burstSeconds);
      for (const mode of voice.modes)
        expected +=
          mode.gain *
          Math.exp(-t / mode.decaySeconds) *
          Math.sin(2 * Math.PI * mode.hz * t);
      maxDiff = Math.max(maxDiff, Math.abs(actual - expected));
    }
    assert.ok(maxDiff < 1 / 65536, `maxDiff=${maxDiff}`);
    assert.ok(counted.count() < 500, `noise reads=${counted.count()}`);

    // Positive control: a longer burst increases noise reads and changes samples.
    const slowBurst = countingStream();
    const slowSample = prepareContactSampler(
      { ...voice, burstSeconds: 0.005 },
      RATE,
      slowBurst.stream,
      pulse,
    );
    let diffCount: number = 0;
    for (let i: number = 0; i < 4000; ++i) {
      const a: number = slowSample(i);
      if (i >= 300 && Math.abs(a) > 0) ++diffCount;
    }
    assert.ok(slowBurst.count() > counted.count() * 5, `slowReads=${slowBurst.count()}`);
    assert.ok(diffCount > 0);
  });
});
