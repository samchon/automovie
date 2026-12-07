import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { ArmFitInput } from "../arm-pose-planning/ArmFitInput";
import { captureHumanArmFitInput } from "./captureHumanArmFitInput";

describe("captureHumanArmFitInput", () => {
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
