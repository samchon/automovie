import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanInfluenceKeys } from "./humanInfluenceKeys";

test("keeps a full window with no ramps as a bare span", () => {
  assert.deepEqual(humanInfluenceKeys({ start: 1, end: 3, rise: 0, fall: 0, peak: 1 }), {
    start: 1,
    end: 3,
  });
});

test("rests at zero before the rise and after the fall, holding the peak between", () => {
  assert.deepEqual(humanInfluenceKeys({ start: 0, end: 2, rise: 0.5, fall: 0.25, peak: 0.8 }), {
    start: 0,
    end: 2,
    weight: [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 0.5, value: 0.8 },
      { type: "stop", time: 1.75, value: 0.8 },
      { type: "stop", time: 2, value: 0 },
    ],
  });
});

test("drops the hold's closing key where the ramps meet and keys a flat partial weight", () => {
  // Ramps of 1 s each fill the 2 s window: the peak's two keys coincide.
  assert.deepEqual(humanInfluenceKeys({ start: 0, end: 2, rise: 1, fall: 1, peak: 1 }).weight, [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 1, value: 1 },
    { type: "stop", time: 2, value: 0 },
  ]);
  assert.deepEqual(humanInfluenceKeys({ start: 1, end: 2, rise: 0, fall: 0, peak: 0.5 }).weight, [
    { type: "stop", time: 1, value: 0.5 },
    { type: "stop", time: 2, value: 0.5 },
  ]);
});
