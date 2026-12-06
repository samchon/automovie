import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { readPhysicalPlaybackStep } from "./readPhysicalPlaybackStep";

describe("readPhysicalPlaybackStep", () => {
  it("recognizes an exact cached instant whose multiplication rounds away from its step", () => {
    const saved = 31 / 120;
    assert.notEqual(saved * 120, 31);
    assert.equal(readPhysicalPlaybackStep(saved, 120, 1), 31);
  });

  it("keeps an off-grid clock fractional", () => {
    assert.equal(readPhysicalPlaybackStep(31.5 / 120, 120, 1), 31.5);
  });

  it("reads the film's end as its rounded step", () => {
    assert.equal(readPhysicalPlaybackStep(0.26, 120, 0.26), 31);
  });
});
