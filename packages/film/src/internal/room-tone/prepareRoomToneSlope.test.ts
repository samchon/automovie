import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneSlope } from "./IRoomToneSlope";
import { prepareRoomToneSlope } from "./prepareRoomToneSlope";
import { roomToneSlopePower } from "./roomToneSlopePower";

const RATE: number = 48_000;
const RISE: number = 10 * Math.log10(2);

describe("prepareRoomToneSlope", (): void => {
  test("white noise needs no slope: every pole meets its zero", (): void => {
    const slope: readonly IRoomToneSlope[] = prepareRoomToneSlope(RISE, RATE, AUTOMOVIE_ROOM_TONE.bandsHz);
    for (const hz of [40, 1000, 15_000])
      assert.ok(Math.abs(roomToneSlopePower(slope, (2 * Math.PI * hz) / RATE) - 1) < 1e-12);
  });

  test("falls by a power of frequency inside the bands", (): void => {
    const slope: readonly IRoomToneSlope[] = prepareRoomToneSlope(-6, RATE, AUTOMOVIE_ROOM_TONE.bandsHz);
    const level = (hz: number): number => 10 * Math.log10(roomToneSlopePower(slope, (2 * Math.PI * hz) / RATE));
    // An octave of white noise rises by 3.01 dB, so the filter falls by 9.01 dB.
    for (const hz of [250, 500]) assert.ok(Math.abs(level(2 * hz) - level(hz) + 6 + RISE) < 0.2, `${level(2 * hz) - level(hz)} dB`);
  });

  test("ends before a pole or zero reaches half the rate", (): void => {
    const slope: readonly IRoomToneSlope[] = prepareRoomToneSlope(-6, RATE, AUTOMOVIE_ROOM_TONE.bandsHz);
    // The zero of 16 kHz would stand at 16 kHz × 2^0.75 = 26.9 kHz.
    assert.equal(slope.length, 9);
    for (const { a1 } of slope) assert.ok(Math.abs(a1) < 1);
  });
});
