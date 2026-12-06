import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSample } from "./prepareSample";

const stances = [
  { index: 0, start: 0, end: 1, position: { x: 0, y: 0, z: 0 }, heading: 350 },
  { index: 1, start: 2, end: 3, position: { x: 1, y: 0.5, z: 2 }, heading: 10 },
];

describe("prepareSample", () => {
  const sample = prepareSample({ lift: 0.1 } as never, stances);
  test("holds a planted foot until its stance ends", () => {
    assert.deepEqual(sample(0.5), { position: { x: 0, y: 0, z: 0 }, heading: 350, planted: true, stance: 0, swing: 0 });
  });
  test("swings on the minimum-jerk share with a half-sine lift", () => {
    const mid = sample(1.5);
    assert.deepEqual(mid.position, { x: 0.5, y: 0.25 + 0.1, z: 1 });
    assert.equal(mid.planted, false);
    assert.equal(mid.swing, 0.5);
    // The heading turns the short way through 0.
    assert.equal(mid.heading, 360);
  });
  test("plants the latest stance at a shared touchdown and holds the last one", () => {
    assert.equal(sample(2).stance, 1);
    assert.equal(sample(2).planted, true);
    assert.equal(sample(9).planted, true);
  });
});
