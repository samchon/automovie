import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import type { IRoomTonePreparedBank } from "./IRoomTonePreparedBank";
import { prepareRoomToneBank } from "./prepareRoomToneBank";

const RATE: number = 48_000;

/** Run a unit impulse through the filters, by their difference equations. */
function impulse(bank: IRoomTonePreparedBank, length: number): Float64Array {
  let source: Float64Array = new Float64Array(length);
  source[0] = 1;
  const run = (x: Float64Array, b: readonly number[], a1: number, a2: number): Float64Array => {
    const y: Float64Array = new Float64Array(length);
    for (let n: number = 0; n < length; ++n)
      y[n] = b[0]! * x[n]! + b[1]! * (x[n - 1] ?? 0) + b[2]! * (x[n - 2] ?? 0) - a1 * (y[n - 1] ?? 0) - a2 * (y[n - 2] ?? 0);
    return y;
  };
  for (const { b0, b1, a1 } of bank.slope) source = run(source, [b0, b1, 0], a1, 0);
  const sum: Float64Array = new Float64Array(length);
  for (const { gain, b0, a1, a2 } of bank.bands) {
    const once: Float64Array = run(source, [b0, 0, -b0], a1, a2);
    run(once, [b0, 0, -b0], a1, a2).forEach((value: number, n: number): void => {
      sum[n] = sum[n]! + gain * value;
    });
  }
  return sum;
}

/** Energy of a signal's spectrum from f/√2 to f√2, on 32 points. */
function octaveEnergy(signal: Float64Array, centre: number): number {
  let energy: number = 0;
  for (let index: number = 0; index < 32; ++index) {
    const hz: number = centre * Math.exp(((index + 0.5) / 32 - 0.5) * Math.LN2);
    const omega: number = (2 * Math.PI * hz) / RATE;
    let re: number = 0;
    let im: number = 0;
    signal.forEach((value: number, n: number): void => {
      re += value * Math.cos(omega * n);
      im += value * Math.sin(omega * n);
    });
    energy += hz * (re * re + im * im);
  }
  return energy;
}

describe("prepareRoomToneBank", (): void => {
  test.each([6, 3.01, 0, -3, -6, -12])("holds every octave of its impulse response on a tilt of %d dB within 0.1 dB", (tilt: number): void => {
    const bank: IRoomTonePreparedBank = prepareRoomToneBank(tilt, RATE);
    const signal: Float64Array = impulse(bank, 2 * bank.runIn);
    const levels: number[] = AUTOMOVIE_ROOM_TONE.bandsHz.map(
      (hz: number): number => 10 * Math.log10(octaveEnergy(signal, hz)) - tilt * Math.log2(hz / 1000),
    );
    const mean: number = levels.reduce((sum: number, level: number): number => sum + level, 0) / levels.length;
    const error: number = Math.max(...levels.map((level: number): number => Math.abs(level - mean)));
    assert.ok(error <= 0.1, `tilt ${tilt}: ${error} dB`);
  });

  test("its power is the energy of its impulse response", (): void => {
    const bank: IRoomTonePreparedBank = prepareRoomToneBank(-6, RATE);
    const energy: number = impulse(bank, 2 * bank.runIn).reduce((sum: number, value: number): number => sum + value * value, 0);
    assert.ok(Math.abs(bank.power / energy - 1) < 1e-6, `${bank.power} against ${energy}`);
  });

  test("places each section at its cookbook band-pass coefficients", (): void => {
    const { bands }: IRoomTonePreparedBank = prepareRoomToneBank(0, RATE);
    AUTOMOVIE_ROOM_TONE.bandsHz.forEach((hz: number, index: number): void => {
      const omega: number = (2 * Math.PI * hz) / RATE;
      const alpha: number = Math.sin(omega) / (2 * (1 / (2 * Math.sinh(Math.LN2 / 2))));
      const band: IRoomToneBand = bands[index]!;
      assert.equal(band.b0, alpha / (1 + alpha));
      assert.equal(band.a1, (-2 * Math.cos(omega)) / (1 + alpha));
      assert.equal(band.a2, (1 - alpha) / (1 + alpha));
    });
  });

  test("leaves out an octave whose centre is at half the rate", (): void => {
    const bank: IRoomTonePreparedBank = prepareRoomToneBank(-6, 32_000);
    assert.equal(bank.bands.length, AUTOMOVIE_ROOM_TONE.bandsHz.length - 1);
    assert.ok(bank.error <= 0.05);
  });
});
