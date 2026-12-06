import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { loadedWalkPace } from "./loadedWalkPace";

/** Middleton et al. 2022, Table 2: 4.75 km/h up to a fifth, 4.6 km/h at two fifths. */
const SLOWEST: number = 4.6 / 4.75;

test("keeps the unloaded pace up to a fifth of the body's mass", () => {
  for (const load of [0, 0.1, 0.2]) assert.equal(loadedWalkPace(load), 1);
});

test("slows linearly to the measured pace at two fifths", () => {
  assert.ok(Math.abs(loadedWalkPace(0.4) - SLOWEST) <= 1e-15);
  // Halfway between the measured loads the pace is halfway between them.
  assert.ok(Math.abs(loadedWalkPace(0.3) - (1 + SLOWEST) / 2) <= 1e-15);
});

test("holds the last measured share beyond two fifths", () => {
  assert.equal(loadedWalkPace(0.9), loadedWalkPace(0.4));
});
