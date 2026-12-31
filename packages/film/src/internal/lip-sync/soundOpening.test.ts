import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readClock } from "../production-clock/readClock";
import { soundOpening } from "./soundOpening";

const RIG = {
  rig: {
    shares: [{ id: "lift" }],
    sounds: [
      { id: "bark", values: [{ of: "jaw", value: 20 }, { of: "lift", value: -10 }, { of: "tail", value: 0 }] },
      { id: "still", values: [] },
    ],
  },
  coordinates: [
    { of: "jaw", axis: null, rest: 2 },
    { of: "neck", axis: "x", rest: 0 },
    { of: "neck", axis: "y", rest: 1 },
  ],
  shares: [{ coordinates: Int32Array.of(1, 2) }],
} as unknown as IAutoMovieResolvedRig;

test("reads the part of the way into a sound from joints, channels and divided turns", (): void => {
  assert.equal(soundOpening(RIG, [2, 0, 1], "bark"), 0);
  // Half of the jaw's way and a whole one of the lift.
  const bark = soundOpening(RIG, [12, -6, -3], "bark");
  assert.ok(bark !== null && Math.abs(bark - 0.75) < 10 ** -12 / 2);
  assert.equal(soundOpening(RIG, [60, -20, -20], "bark"), 1);
  assert.equal(soundOpening(RIG, [-9, 0, 1], "bark"), 0);
});

test("tells a body without the sound from one that is silent", (): void => {
  assert.equal(soundOpening(RIG, [2, 0, 1], "aa"), null);
  assert.equal(soundOpening(RIG, [2, 0, 1], "still"), null);
});

test("indexes mounted speaker rig sounds once per rig lifetime and refreshes on changed coordinates (#8267)", (): void => {
  let soundArrayReads: number = 0;
  const soundList = Array.from({ length: 32 }, (_, i) => ({
    id: `s-${i}`,
    values: [{ of: `j-${i}`, value: 10 }],
  }));
  const coordinates = Array.from({ length: 32 }, (_, i) => ({
    of: `j-${i}`,
    axis: null,
    rest: 0,
  }));
  const rigDecl = {
    shares: [],
    get sounds() {
      ++soundArrayReads;
      return soundList;
    },
  };
  const mounted = {
    rig: rigDecl,
    coordinates,
    shares: [],
  } as unknown as IAutoMovieResolvedRig;
  const values = new Array<number>(32).fill(5);

  for (let call: number = 0; call < 64; ++call) {
    assert.equal(soundOpening(mounted, values, "s-31"), 0.5);
  }
  // Rig sound list is indexed ONCE for all 64 calls.
  assert.equal(soundArrayReads, 1);

  // Supplying a fresh coordinates array with shifted rest invalidates and re-indexes cleanly.
  const shiftedCoords = coordinates.map((c) => ({ ...c, rest: 2 }));
  const shifted = {
    rig: rigDecl,
    coordinates: shiftedCoords,
    shares: [],
  } as unknown as IAutoMovieResolvedRig;
  assert.equal(soundOpening(shifted, values, "s-31"), 0.3);
  assert.equal(soundArrayReads, 2);

  // readClock reuses prepared rates across repeated calls and still rejects invalid rates.
  const clock = readClock();
  const rate = { numerator: 30000, denominator: 1001 };
  const s1 = clock.seconds(24, rate);
  const s2 = clock.seconds(48, rate);
  assert.ok(s1.success && s2.success && s2.value > s1.value);
  const bad = clock.seconds(1, { numerator: 0, denominator: 1 });
  assert.equal(bad.success, false);
});
