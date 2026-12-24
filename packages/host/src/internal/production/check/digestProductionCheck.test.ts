import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { digestProductionCheck } from "./digestProductionCheck";

describe("digestProductionCheck", () => {
  test("changes with the definition, its functions, the format and the inputs, and with nothing else", () => {
    const check = {
      id: "gap",
      minimum: -Infinity,
      measure: (): number => 1,
    };
    const inputs = [
      ["a.json", "1"],
      ["b.json", "2"],
    ] as const;
    const digest: string = digestProductionCheck(check, 1, inputs);
    for (const same of [
      digestProductionCheck({ ...check, enabled: false }, 1, inputs),
      digestProductionCheck(
        { measure: check.measure, minimum: -Infinity, id: "gap" },
        1,
        inputs,
      ),
      digestProductionCheck(check, 1, [inputs[1], inputs[0]]),
    ])
      assert.equal(same, digest);
    for (const other of [
      digestProductionCheck({ ...check, minimum: Infinity }, 1, inputs),
      digestProductionCheck({ ...check, measure: () => 2 }, 1, inputs),
      digestProductionCheck(check, 2, inputs),
      digestProductionCheck(check, 1, [inputs[0], ["b.json", "3"]]),
    ])
      assert.notEqual(other, digest);
  });
});
