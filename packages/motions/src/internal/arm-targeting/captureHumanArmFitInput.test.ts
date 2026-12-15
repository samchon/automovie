import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { ArmFitInput } from "../arm-pose-planning/ArmFitInput";
import { captureHumanArmFitInput } from "./captureHumanArmFitInput";

describe("captureHumanArmFitInput", () => {
  test("keeps equal snapshots and notices mutations on the same source object", (): void => {
    const point: number[] = [1, 2, 3];
    let reads: number = 0;
    const sample: readonly unknown[] = [
      { get position(): number[] { ++reads; return point; } },
      { rotation: [0, 0, 0, 1] },
    ];
    const original: ArmFitInput = captureHumanArmFitInput(sample);
    assert.equal(captureHumanArmFitInput(sample, original), original);
    point[1] = 7;
    const changed: ArmFitInput = captureHumanArmFitInput(sample, original);
    assert.ok(original !== null && typeof original === "object" && original.type === "list");
    assert.ok(changed !== null && typeof changed === "object" && changed.type === "list");
    assert.notEqual(changed.entries[0], original.entries[0]);
    assert.equal(changed.entries[1], original.entries[1]);
    assert.equal(reads, 3);
    point.pop();
    assert.notEqual(captureHumanArmFitInput(sample, changed), changed);
    assert.notEqual(captureHumanArmFitInput([{}, sample[1]], changed), changed);
    assert.notEqual(captureHumanArmFitInput(sample.slice(0, 1), changed), changed);
    point.splice(1, 1, 2, 3);
    assert.equal(captureHumanArmFitInput(sample, original), original);
  });

  test("preserves list and record order, normalizes nonfinite numbers to null, and drops callbacks/undefined from records", () => {
    const captured: ArmFitInput = captureHumanArmFitInput([
      1,
      NaN,
      Infinity,
      -Infinity,
      true,
      "ok",
      undefined,
      (): number => 42,
      {
        z: 3,
        a: "first-alpha-second-key",
        skipFn: (): void => {},
        skipUndef: undefined,
        badNum: Number.POSITIVE_INFINITY,
        nested: [null, 0],
      },
    ]);

    assert.deepEqual(captured, {
      type: "list",
      entries: [
        1,
        null,
        null,
        null,
        true,
        "ok",
        null,
        null,
        {
          type: "record",
          entries: [
            { name: "z", value: 3 },
            { name: "a", value: "first-alpha-second-key" },
            { name: "badNum", value: null },
            { name: "nested", value: { type: "list", entries: [null, 0] } },
          ],
        },
      ],
    });
  });
});
