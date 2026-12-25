import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import { createRoomToneLoop } from "./createRoomToneLoop";

const RATE: number = 48_000;
const LOOP: number = AUTOMOVIE_ROOM_TONE.loopSeconds * RATE;

describe("createRoomToneLoop", (): void => {
  test("has an RMS of one at the length of a short bed", (): void => {
    const loop: Float64Array = createRoomToneLoop({ tilt: -6, seed: 1, rate: RATE, length: 24_000 });
    assert.equal(loop.length, 24_000);
    assert.ok(Math.abs(loop.reduce((sum: number, x: number): number => sum + x * x, 0) / loop.length - 1) < 1e-9);
  });

  test("runs on from its end into its start", (): void => {
    const loop: Float64Array = createRoomToneLoop({ tilt: -9, seed: 1, rate: RATE, length: 3 * LOOP });
    assert.equal(loop.length, LOOP);
    let largest: number = 0;
    for (let index: number = 1; index < loop.length; ++index)
      largest = Math.max(largest, Math.abs(loop[index]! - loop[index - 1]!));
    assert.ok(Math.abs(loop[0]! - loop[LOOP - 1]!) <= largest);
  });
});
