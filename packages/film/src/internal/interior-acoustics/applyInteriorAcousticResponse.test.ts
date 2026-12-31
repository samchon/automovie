import { SPEED_OF_SOUND } from "./SPEED_OF_SOUND";
import { nclose, throwsError } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieProductionAcousticResponse } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createInteriorAcousticTestInputs } from "../test/engine/audio/createInteriorAcousticTestInputs";
import * as applyInteriorAcousticResponseModule from "./applyInteriorAcousticResponse";
import { prepareLateTail } from "./prepareLateTail";
import { test12ValuesClose } from "../test/engine/test12ValuesClose";

function applyInteriorAcousticResponse(props: Parameters<typeof applyInteriorAcousticResponseModule.applyInteriorAcousticResponse>[0]): Float32Array {
  const response: ReturnType<typeof applyInteriorAcousticResponseModule.applyInteriorAcousticResponse> = applyInteriorAcousticResponseModule.applyInteriorAcousticResponse(props);
  assert.ok(response.success, response.success ? undefined : response.errors.map(({ reason }) => reason).join("\n"));
  return response.value;
}

function roomRefused(props: Parameters<typeof applyInteriorAcousticResponseModule.applyInteriorAcousticResponse>[0], reason: string): boolean {
  const response: ReturnType<typeof applyInteriorAcousticResponseModule.applyInteriorAcousticResponse> = applyInteriorAcousticResponseModule.applyInteriorAcousticResponse(props);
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

  test("the delay preceding the diffuse tail does not wrap at the signed index boundary", (): void => {
    // Inspect the arithmetic only. No delay line or PCM buffer is allocated here.
    for (const delay of [0x7fff_ffff, 0x8000_0000]) {
      const tail = prepareLateTail(0.25, undefined, 4, 1, delay / 2);
      assert.equal(tail.frames, delay + 1);
    }
  });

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

  test("a band in the middle or alone holds the energy of its own time, and decay across the whole interval agrees with the isolated second return and with a sustained band", (): void => {
    // ISO 3382-1:2009 §6 fits the backward integral in decibels by
    // least squares from -5 dB through -35 dB. Also report both crossings
    // and the part after the excitation has ended to distinguish the
    // reverberant response from the 100 ms duration of the chord.
    function decay(signal: Float32Array, stop: number) {
      const integral = new Float64Array(signal.length + 1);
      for (let i = signal.length - 1; i >= 0; --i) {
        const v = signal[i]!;
        integral[i] = integral[i + 1]! + v * v;
      }
      const start = integral.findIndex((value) => value < integral[0]! / Math.sqrt(10));
      const end = integral.findIndex((value) => value < integral[0]! / (1000 * Math.sqrt(10)));
      function fit(from: number) {
        const mid = (from + end) / 2;
        let variance = 0;
        let covariance = 0;
        for (let i = from; i <= end; ++i) {
          const level = 10 * AutoMovieGeometryMath.log(integral[i]! / integral[0]!) / Math.LN10;
          variance += (i - mid) * (i - mid);
          covariance += (i - mid) * level;
        }
        return (-60 * variance) / (RATE * covariance);
      }
      return {
        start: start / RATE, end: end / RATE, fitted: fit(start),
        free: stop <= start ? fit(start) : fit(stop),
      };
    }
    const { response } = createInteriorAcousticTestInputs();
    const base = response("same-room", 0.8, 1, null);
    assert.ok(base.success);
    const flat: number = energy(chordTail(950, 1050, {}));
    const results = [0.4, 0.8, 1.6].map((seconds) => {
      const centre = { hz: 1000, reverberationTimeSeconds: seconds };
      const bands = [centre];
      const wet = applyInteriorAcousticResponse({
        samples: Float32Array.of(1), channels: 1, sampleRate: RATE,
        response: { ...base, value: { ...base.value, bands } },
      });
      const impulse = wet.slice();
      impulse[0] = 0;
      // At twice the first delay, coprime lengths isolate a single
      // round trip through one row of the 16-line orthogonal matrix.
      const d = impulse.findIndex((value) => value !== 0);
      const ratio = Math.sqrt(16) * impulse[2 * d]! / impulse[d]!;
      const expected = AutoMovieGeometryMath.exp((-3 * Math.LN10 * d) / (RATE * seconds));
      const middle = [
        { hz: 250, reverberationTimeSeconds: 0.8 }, centre,
        { hz: 8000, reverberationTimeSeconds: 0.8 },
      ];
      const alone = chordTail(950, 1050, { bands });
      const between = chordTail(950, 1050, { bands: middle });
      // The outer bands keep the same limit of one decibel.
      for (const tail of [alone, between]) {
        const held: number = energy(tail) / flat;
        assert.ok(decibels(held / (seconds / 0.8)) < 1, `${seconds} s hold ${held}`);
      }
      return {
        seconds, d, ratio, expected, impulse: decay(impulse, 0),
        single: decay(alone, RATE / 10), combined: decay(between, RATE / 10),
      };
    });
    // Both arrivals round to binary32, with a relative error of at
    // most 2^-24 each. Four such units include their division.
    assert.ok(results.every(({ seconds, d, ratio, expected, impulse, single, combined }) =>
      d > 0 && nclose(ratio, expected, 4 / 16777216) &&
      [impulse, single, combined].every(({ fitted }) => Math.abs(fitted / seconds - 1) < 0.05)),
    JSON.stringify(results));
  });

  test("room bands prepare once and clip the tail without retaining input or filter state", (): void => {
    const rate = 16000;
    const first = 80;
    const wave = Float32Array.of(0, 1, -0.25, 0.5);
    for (const centres of [[250, 1000, 8000], [500, 1000, 2000], [980, 1000, 1020]]) {
      let reads = 0;
      const bands = centres.map((hz, i) => ({
        hz,
        get reverberationTimeSeconds() { ++reads; return i === 1 ? 0.25 : 0.125; },
      }));
      const tail = prepareLateTail(0.125, bands, rate, 1, 0.01);
      const prepared = reads;
      assert.ok(prepared > 0);
      assert.equal(tail.frames, first + rate / 4);
      function send(input: Float32Array, size: number) {
        const out = new Float32Array(size);
        tail.add(input, 0, input.length - 1, out, 1);
        return out;
      }
      const single = send(wave, wave.length + tail.frames);
      const padded = new Float32Array(wave.length + first);
      padded.set(wave);
      assert.deepEqual(send(padded, single.length), single);
      assert.deepEqual(send(wave, 2 * first), single.subarray(0, 2 * first));
      assert.equal(single.findIndex((v) => v !== 0), first + 1);
      // Check every output sample, including the crossover decay after the source ends.
      assert.ok(single.every(Number.isFinite));
      assert.ok(send(new Float32Array(wave.length), single.length).every((v) => v === 0));
      assert.deepEqual(send(wave, single.length), single);
      assert.equal(reads, prepared);
    }
  });

  test("equal decays and crossovers outside Nyquist leave one unchanged input", (): void => {
    const { response } = createInteriorAcousticTestInputs();
    const initial = response("same-room", 0.125, 1, null);
    assert.ok(initial.success);
    const send = (bands: IAutoMovieProductionAcousticResponse.IAvailable["bands"]) =>
      applyInteriorAcousticResponse({
        channels: 2, sampleRate: 16000, samples: Float32Array.of(0.25, -0.125, 0.5, 1),
        response: { ...initial, value: { ...initial.value, ...(bands && { bands }) } },
      });
    const control = send(undefined);
    const band = (hz: number, reverberationTimeSeconds = 0.125) => ({ hz, reverberationTimeSeconds });
    assert.deepEqual(send([band(500), band(1000), band(2000)]), control);
    assert.deepEqual(send([band(1000), band(4000), band(64000, 0.75)]), control);
  });

  test("a room beyond the PCM address range keeps dry audio and the original warnings", (): void => {
    const { response } = createInteriorAcousticTestInputs();
    const initial = response("same-room", 0.125, 1, null);
    assert.ok(initial.success);
    const samples = Float32Array.of(0.5, -0.25);
    const warning = {
      domain: "constraint", severity: "warning", kind: "range", path: "$input.response",
      value: null, expected: "Known delays", reason: "Estimated speed.", fix: "Measure the speed.",
    } as const;
    const result = applyInteriorAcousticResponseModule.applyInteriorAcousticResponse({
      channels: 2, sampleRate: RATE, samples,
      response: { ...initial, warnings: [warning], value: {
        ...initial.value, room: { volumeCubicMeters: 1e308, surfaceSquareMeters: 1 },
      } },
    });
    assert.ok(!result.success);
    assert.deepEqual(result.value, samples);
    assert.notEqual(result.value, samples);
    assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [["range", "$input.response.value"]]);
    assert.deepEqual(result.warnings, [warning]);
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
      // Goertzel's recurrence gives the power of one frequency.
      const turn: number = 2 * Math.cos(2 * Math.PI * frequency / RATE);
      let last: number = 0;
      let before: number = 0;
      for (const sample of tail) [before, last] = [last, sample + turn * last - before];
      return 10 * Math.log10(last * last + before * before - turn * last * before);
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

  test("applies per-band transmissionBands for different-room paths and refuses invalid bands (#8846)", (): void => {
    const { response } = createInteriorAcousticTestInputs();
    const across = response("different-room", null, null, 0.24);
    assert.ok(across.success && across.value.type === "available");

    function sineTone(hz: number): Float32Array {
      const length: number = Math.round(0.2 * RATE);
      return Float32Array.from({ length }, (_, i): number =>
        Math.sin((2 * Math.PI * hz * i) / RATE),
      );
    }

    const lowTone: Float32Array = sineTone(250);
    const highTone: Float32Array = sineTone(4000);

    // Closed door muffles highs (0.10 at 4 kHz) relative to lows (0.42 at 250 Hz).
    const closedBands = [
      { hz: 250, gain: 0.42 },
      { hz: 1000, gain: 0.24 },
      { hz: 4000, gain: 0.1 },
    ] as const;
    const openBands = [
      { hz: 250, gain: 0.72 },
      { hz: 1000, gain: 0.65 },
      { hz: 4000, gain: 0.55 },
    ] as const;

    const closedLow: Float32Array = applyInteriorAcousticResponse({
      samples: lowTone,
      channels: 1,
      sampleRate: RATE,
      response: { ...across, value: { ...across.value, transmissionBands: closedBands } },
    });
    const closedHigh: Float32Array = applyInteriorAcousticResponse({
      samples: highTone,
      channels: 1,
      sampleRate: RATE,
      response: { ...across, value: { ...across.value, transmissionBands: closedBands } },
    });
    const openHigh: Float32Array = applyInteriorAcousticResponse({
      samples: highTone,
      channels: 1,
      sampleRate: RATE,
      response: { ...across, value: { ...across.value, transmissionBands: openBands } },
    });

    // Steady-state second half avoids filter startup transient.
    const rms = (buf: Float32Array): number => {
      const half: number = Math.floor(buf.length / 2);
      let sum: number = 0;
      for (let i: number = half; i < buf.length; ++i) sum += buf[i]! * buf[i]!;
      return Math.sqrt(sum / (buf.length - half));
    };
    const lowRmsIn: number = rms(lowTone);
    const highRmsIn: number = rms(highTone);
    const closedLowGain: number = rms(closedLow) / lowRmsIn;
    const closedHighGain: number = rms(closedHigh) / highRmsIn;
    const openHighGain: number = rms(openHigh) / highRmsIn;

    assert.ok(Math.abs(closedLowGain - 0.42) < 0.05, `closed 250 Hz gain=${closedLowGain}`);
    assert.ok(Math.abs(closedHighGain - 0.1) < 0.03, `closed 4 kHz gain=${closedHighGain}`);
    assert.ok(Math.abs(openHighGain - 0.55) < 0.05, `open 4 kHz gain=${openHighGain}`);
    assert.ok(openHighGain > closedHighGain * 4, "open doorway stays much brighter than closed door");

    // Uniform transmissionBands matches scalar transmissionGain bit-for-bit.
    const uniformBands = [
      { hz: 250, gain: 0.24 },
      { hz: 4000, gain: 0.24 },
    ] as const;
    const scalarOut: Float32Array = applyInteriorAcousticResponse({
      samples: lowTone.subarray(0, 128),
      channels: 1,
      sampleRate: RATE,
      response: across,
    });
    const uniformOut: Float32Array = applyInteriorAcousticResponse({
      samples: lowTone.subarray(0, 128),
      channels: 1,
      sampleRate: RATE,
      response: { ...across, value: { ...across.value, transmissionBands: uniformBands } },
    });
    assert.deepEqual(uniformOut, scalarOut);

    // Invalid transmissionBands are refused while preserving dry PCM.
    const dry: Float32Array = Float32Array.of(0.5, -0.5);
    assert.ok(
      roomRefused(
        {
          samples: dry,
          channels: 1,
          sampleRate: RATE,
          response: { ...across, value: { ...across.value, transmissionBands: [] } },
        },
        "transmission bands",
      ),
    );
    assert.ok(
      roomRefused(
        {
          samples: dry,
          channels: 1,
          sampleRate: RATE,
          response: {
            ...across,
            value: {
              ...across.value,
              transmissionBands: [
                { hz: 1000, gain: 0.5 },
                { hz: 500, gain: 0.2 },
              ],
            },
          },
        },
        "transmission bands",
      ),
    );
    assert.ok(
      roomRefused(
        {
          samples: dry,
          channels: 1,
          sampleRate: RATE,
          response: {
            ...across,
            value: {
              ...across.value,
              transmissionBands: [{ hz: 1000, gain: 1.5 }],
            },
          },
        },
        "transmission bands",
      ),
    );
  });
});
