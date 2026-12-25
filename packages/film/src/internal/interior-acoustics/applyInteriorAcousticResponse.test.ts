import { SPEED_OF_SOUND } from "./SPEED_OF_SOUND";
import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieProductionAcousticResponse } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createInteriorAcousticTestInputs } from "../test/engine/audio/createInteriorAcousticTestInputs";
import { applyInteriorAcousticResponse as outcome } from "./applyInteriorAcousticResponse";
import { test12ValuesClose } from "../test/engine/test12ValuesClose";

function applyInteriorAcousticResponse(props: Parameters<typeof outcome>[0]): Float32Array {
  const response: ReturnType<typeof outcome> = outcome(props);
  assert.ok(response.success, response.success ? undefined : response.errors.map(({ reason }) => reason).join("\n"));
  return response.value;
}

function roomRefused(props: Parameters<typeof outcome>[0], reason: string): boolean {
  const response: ReturnType<typeof outcome> = outcome(props);
  assert.equal(response.success, false);
  assert.deepEqual(response.value, props.samples);
  return response.errors.some((error) => error.reason.includes(reason));
}

describe("applyInteriorAcousticResponse", (): void => {
  const RATE: number = 48_000;

  /** The tail of a unit impulse in the first channel, one array for each channel. */
  function tails(seconds: number, ratio: number, channels: number): Float32Array[] {
    const { response } = createInteriorAcousticTestInputs();
    const samples: Float32Array = new Float32Array(channels);
    samples[0] = 1;
    const wet: Float32Array = applyInteriorAcousticResponse({
      samples, channels, sampleRate: RATE, response: response("same-room", seconds, ratio, null),
    });
    assert.deepEqual(wet.slice(0, channels), samples);
    return Array.from({ length: channels }, (_, c): Float32Array =>
      wet.filter((_sample, i): boolean => i >= channels && i % channels === c));
  }

  /** Decibels between an energy and one. The level of a tail is reckoned as if all delays held the same. */
  function decibels(ratio: number): number {
    return Math.abs(10 * Math.log10(ratio));
  }

  function energy(samples: Float32Array): number {
    return samples.reduce((sum: number, sample: number): number => sum + sample * sample, 0);
  }

  test("the sound of a room decays by 60 dB in its reverberation time, however long that is", (): void => {
    for (const seconds of [0.3, 1, 5]) {
      const tail: Float32Array = tails(seconds, 1, 1)[0]!;
      assert.ok(Math.abs(tail.length / RATE - seconds) < 0.1 * seconds);
      // Schroeder's backward integral between 5 and 35 dB down spans half of the decay.
      const left: Float64Array = new Float64Array(tail.length + 1);
      for (let i: number = tail.length - 1; i >= 0; --i) left[i] = left[i + 1]! + tail[i]! * tail[i]!;
      const start: number = left.findIndex((value): boolean => value < left[0]! * 10 ** -0.5);
      const end: number = left.findIndex((value): boolean => value < left[0]! * 10 ** -3.5);
      assert.ok(Math.abs(2 * (end - start) / RATE / seconds - 1) < 0.05, `${2 * (end - start) / RATE} is not ${seconds}`);
    }
  });

  test("the diffuse energy is the direct energy over the declared ratio, spread over the channels", (): void => {
    for (const ratio of [0.1, 1, 8]) {
      assert.ok(decibels(energy(tails(0.8, ratio, 1)[0]!) * ratio) < 1);
      const [left, right] = tails(0.8, ratio, 2);
      assert.ok(decibels((energy(left!) + energy(right!)) * ratio) < 1);
      const common: number = left!.reduce((sum, sample, i): number => sum + sample * right![i]!, 0);
      assert.ok(Math.abs(common) / Math.sqrt(energy(left!) * energy(right!)) < 0.1);
    }
  });

  /** The tail of 40 tones between two frequencies, in a room of 0.8 s. */
  function chordTail(
    low: number, high: number, facts: Pick<IAutoMovieProductionAcousticResponse.IAvailable, "room" | "bands">,
  ): Float32Array {
    const { response } = createInteriorAcousticTestInputs();
    const same = response("same-room", 0.8, 1, null);
    assert.ok(same.success);
    const samples: Float32Array = Float32Array.from({ length: 0.1 * RATE }, (_, i): number => {
      let sum: number = 0;
      for (let n: number = 0; n < 40; ++n) sum += Math.sin(2 * Math.PI * (low + (high - low) * n / 39) * i / RATE + n * n);
      return Math.sin(Math.PI * i / (0.1 * RATE)) ** 2 * sum / 40;
    });
    const wet: Float32Array = applyInteriorAcousticResponse({
      samples, channels: 1, sampleRate: RATE, response: { ...same, value: { ...same.value, ...facts } },
    });
    return wet.map((sample, i): number => sample - (samples[i] ?? 0));
  }

  test("the first and the last band decay in their own time and hold the energy of that time", (): void => {
    const bands = [{ hz: 250, reverberationTimeSeconds: 1.6 }, { hz: 8000, reverberationTimeSeconds: 0.4 }];
    for (const [low, high, seconds] of [[200, 300, 1.6], [7900, 8100, 0.4]] as const) {
      const tail: Float32Array = chordTail(low, high, { bands });
      // The same tones in the same room without bands keep the scatter of its modes out of the ratio.
      const held: number = energy(tail) / energy(chordTail(low, high, {}));
      assert.ok(decibels(held / (seconds / 0.8)) < 1, `${low} Hz holds ${held}`);
      const left: Float64Array = new Float64Array(tail.length + 1);
      for (let i: number = tail.length - 1; i >= 0; --i) left[i] = left[i + 1]! + tail[i]! * tail[i]!;
      const start: number = left.findIndex((value): boolean => value < left[0]! * 10 ** -0.5);
      const end: number = left.findIndex((value): boolean => value < left[0]! * 10 ** -3.5);
      assert.ok(Math.abs(2 * (end - start) / RATE / seconds - 1) < 0.05, `${low} Hz: ${2 * (end - start) / RATE} is not ${seconds}`);
    }
  });

  test("a larger room of the same time brings its first reflection later", (): void => {
    // The mean paths are 4 V / S: 2 m in a cube of 3 m, 20 m in one of 30 m.
    const [small, large] = [3, 30].map((side): number =>
      chordTail(900, 1100, { room: { volumeCubicMeters: side ** 3, surfaceSquareMeters: 6 * side ** 2 } })
        .findIndex((sample): boolean => sample !== 0) / RATE);
    assert.ok(Math.abs(small! / (1 / SPEED_OF_SOUND) - 1) < 0.05 && Math.abs(large! / (10 / SPEED_OF_SOUND) - 1) < 0.05, `${small} s and ${large} s`);
    const { response } = createInteriorAcousticTestInputs();
    const same = response("same-room", 0.8, 1, null);
    assert.ok(same.success && same.value.type === "available");
    const refused = (facts: Pick<IAutoMovieProductionAcousticResponse.IAvailable, "room" | "bands">, reason: string): boolean => roomRefused({
      samples: Float32Array.of(1, 0), channels: 1, sampleRate: 100, response: { ...same, value: { ...same.value, ...facts } },
    }, reason);
    assert.ok(refused({ room: { volumeCubicMeters: 0, surfaceSquareMeters: 6 } }, "positive volume"));
    assert.ok(refused({ bands: [] }, "rising frequencies"));
    assert.ok(refused({ bands: [{ hz: 500, reverberationTimeSeconds: 1 }, { hz: 500, reverberationTimeSeconds: 1 }] }, "rising frequencies"));
  });

  test("ten channels stay as loud together and as different from each other as two", (): void => {
    const all: Float32Array[] = tails(0.5, 1, 10);
    assert.ok(decibels(all.reduce((sum, tail): number => sum + energy(tail), 0)) < 1);
    for (const [i, a] of all.entries())
      for (const b of all.slice(i + 1)) {
        const common: number = a.reduce((sum, sample, n): number => sum + sample * b[n]!, 0);
        assert.ok(Math.abs(common) / Math.sqrt(energy(a) * energy(b)) < 0.2);
      }
  });

  test("the echoes have no common pitch and keep the silence silent", (): void => {
    const tail: Float32Array = tails(1, 1, 1)[0]!;
    function level(frequency: number): number {
      let re: number = 0;
      let im: number = 0;
      for (let i: number = 0; i < tail.length; ++i) {
        re += tail[i]! * Math.cos(2 * Math.PI * frequency * i / RATE);
        im += tail[i]! * Math.sin(2 * Math.PI * frequency * i / RATE);
      }
      return 10 * Math.log10(re * re + im * im);
    }
    // A copy each 20 ms stands out at every multiple of 50 Hz.
    let above: number = 0;
    for (let n: number = 1; n <= 40; ++n) above += (level(50 * n) - (level(50 * n - 17) + level(50 * n + 17)) / 2) / 40;
    assert.ok(above < 3, `${above} dB above the neighbours`);
    const { response } = createInteriorAcousticTestInputs();
    const silent: Float32Array = applyInteriorAcousticResponse({
      samples: new Float32Array(10), channels: 2, sampleRate: RATE, response: response("same-room", 0.3, 1, null),
    });
    assert.ok(silent.every((sample): boolean => sample === 0));
    assert.deepEqual(tails(1, 1, 1)[0], tail);
  });

  test("PCM clock, shape and path-specific facts refuse their invalid boundaries while the response basis remains supported", (): void => {
    const { response } = createInteriorAcousticTestInputs();

    const same = response("same-room", 0.322, 1, null);

    const across = response("different-room", null, null, 0.1);

    const dry: Float32Array = Float32Array.from([1, 0]);

    assert.deepEqual([
        same.success ? "available" : same.value.type,
        across.success ? "available" : across.value.type,
      ], ["available", "available"], "both arranged room-response bases are available before invalidating facts");

    assert.ok(same.success && same.value.type === "available");
    assert.ok(across.success && across.value.type === "available");
    const availableSame = { ...same, value: same.value };
    const availableAcross = { ...across, value: across.value };

    assert.deepEqual({
        zeroChannels: throwsError(
          (): Float32Array =>
            applyInteriorAcousticResponse({
              samples: dry,
              channels: 0,
              sampleRate: 100,
              response: availableSame,
            }),
          "channels must be positive",
        ),
        zeroRate: throwsError(
          (): Float32Array =>
            applyInteriorAcousticResponse({
              samples: dry,
              channels: 1,
              sampleRate: 0,
              response: availableSame,
            }),
          "sample rate",
        ),
        incompleteFrame: throwsError(
          (): Float32Array =>
            applyInteriorAcousticResponse({
              samples: Float32Array.from([1]),
              channels: 2,
              sampleRate: 100,
              response: availableSame,
            }),
          "complete frames",
        ),
        emptyPcm: throwsError(
          (): Float32Array =>
            applyInteriorAcousticResponse({
              samples: new Float32Array(),
              channels: 1,
              sampleRate: 100,
              response: availableSame,
            }),
          "must not be empty",
        ),
        nullTransmission: roomRefused({
              samples: dry,
              channels: 1,
              sampleRate: 100,
              response: { ...availableAcross, value: { ...availableAcross.value, transmissionGain: null } },
            },
          "transmission gain",
        ),
        negativeTransmission: roomRefused({
              samples: dry,
              channels: 1,
              sampleRate: 100,
              response: { ...availableAcross, value: { ...availableAcross.value, transmissionGain: -1 } },
            },
          "transmission gain",
        ),
        excessTransmission: roomRefused({
              samples: dry,
              channels: 1,
              sampleRate: 100,
              response: { ...availableAcross, value: { ...availableAcross.value, transmissionGain: 2 } },
            },
          "transmission gain",
        ),
        nullReverberation: roomRefused({
              samples: dry,
              channels: 1,
              sampleRate: 100,
              response: {
                ...availableSame,
                value: { ...availableSame.value, reverberationTimeSeconds: null },
              },
            },
          "reverberation time",
        ),
        zeroReverberation: roomRefused({
              samples: dry,
              channels: 1,
              sampleRate: 100,
              response: { ...availableSame, value: { ...availableSame.value, reverberationTimeSeconds: 0 } },
            },
          "reverberation time",
        ),
        nullRatio: roomRefused({
              samples: dry,
              channels: 1,
              sampleRate: 100,
              response: { ...availableSame, value: { ...availableSame.value, directToDiffuseRatio: null } },
            },
          "direct-to-diffuse ratio",
        ),
        zeroRatio: roomRefused({
              samples: dry,
              channels: 1,
              sampleRate: 100,
              response: { ...availableSame, value: { ...availableSame.value, directToDiffuseRatio: 0 } },
            },
          "direct-to-diffuse ratio",
        ),
      }, {
        zeroChannels: true,
        zeroRate: true,
        incompleteFrame: true,
        emptyPcm: true,
        nullTransmission: true,
        negativeTransmission: true,
        excessTransmission: true,
        nullReverberation: true,
        zeroReverberation: true,
        nullRatio: true,
        zeroRatio: true,
      }, "PCM application refuses invalid clocks, shapes, and path-specific facts");
  });

  test("supported room paths retain an impulse onset and add a delayed tail without changing the caller's dry buffer", (): void => {
    const { response } = createInteriorAcousticTestInputs();

    const same = response("same-room", 0.322, 1, null);

    const across = response("different-room", null, null, 0.1);

    const outdoor = response("outdoor", null, null, null);

    if (!same.success || !across.success)
      throw new Error("positive acoustic responses unexpectedly unavailable");

    const dry: Float32Array = Float32Array.from([1, 0]);

    const wet: Float32Array = applyInteriorAcousticResponse({
      samples: dry,
      channels: 1,
      sampleRate: 100,
      response: same,
    });

    const transmitted: Float32Array =
      applyInteriorAcousticResponse({
        samples: dry,
        channels: 1,
        sampleRate: 100,
        response: across,
      });

    const outdoors: Float32Array =
      applyInteriorAcousticResponse({
        samples: dry,
        channels: 1,
        sampleRate: 100,
        response: outdoor,
      });

    assert.ok(test12ValuesClose(
        {
          wetStartsDry: wet[0],
          wetHasTail:
            wet.length > dry.length &&
            wet.slice(1).some((x: number): boolean => x !== 0),
          transmitted: nclose(transmitted[0]!, 0.1, 1e-6),
          outdoorBytes: Buffer.from(outdoors.buffer).equals(
            Buffer.from(dry.buffer),
          ),
        },
        {
          wetStartsDry: 1,
          wetHasTail: true,
          transmitted: true,
          outdoorBytes: true,
        },
      ), "the bounded tier adds a finite tail, transmits across rooms, and copies outdoors");
    assert.ok(test12ValuesClose(Array.from(dry), [1, 0]), "supported paths retain their borrowed dry samples");
  });
});
