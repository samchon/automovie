import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRiseStage } from "./IRiseStage";
import { riseStage } from "./riseStage";

describe("riseStage", () => {
  // The stage's ranged length, or nothing when it is not a range.
  function ranged(length: IRiseStage["length"]) {
    return typeof length === "object" && length !== null && "type" in length && length.type === "range"
      ? length.range
      : undefined;
  }

  test("keys each stance's timing on its own quantity, so stances draw independently", () => {
    const keys: string[] = (["sit", "squat", "prone", "palmsDown", "quadruped", "halfKneel", "stood"] as const).map(
      (stage) => {
        const range = ranged(riseStage(stage, stage, 1).length);
        assert.ok(range !== undefined, stage);
        return range.key;
      },
    );
    assert.equal(new Set(keys).size, keys.length);
    for (const key of keys) assert.ok(key.startsWith("getUp."), key);
  });

  test("times a provisional stage at the given seconds for every skill", () => {
    const { event, length } = riseStage("squat", "squatting", 0.65);
    assert.equal(event, "squatting");
    const range = ranged(length);
    assert.ok(range !== undefined);
    assert.equal(range.novice, 0.65);
    assert.equal(range.elite, 0.65);
    assert.equal(range.source.type, "provisional");
  });
});
