import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { expect, test } from "vitest";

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
  expect(soundOpening(RIG, [12, -6, -3], "bark")).toBeCloseTo(0.75, 12);
  assert.equal(soundOpening(RIG, [60, -20, -20], "bark"), 1);
  assert.equal(soundOpening(RIG, [-9, 0, 1], "bark"), 0);
});

test("tells a body without the sound from one that is silent", (): void => {
  assert.equal(soundOpening(RIG, [2, 0, 1], "aa"), null);
  assert.equal(soundOpening(RIG, [2, 0, 1], "still"), null);
});
