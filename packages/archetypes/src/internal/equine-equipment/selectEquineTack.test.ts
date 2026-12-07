import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { selectEquineTack } from "./selectEquineTack";

describe("Equine tack choices", (): void => {
  test("require a clearance only for a pack", (): void => {
    for (const kind of ["saddle", "harness", "bare"] as const)
      assert.deepEqual(selectEquineTack(kind, undefined, "horse"), { kind });
    assert.deepEqual(selectEquineTack("pack", 0.0625, "horse"), {
      kind: "pack",
      croupClearance: 0.0625,
    });
    assert.throws(() => selectEquineTack("pack", undefined, "horse"), /croupClearance/u);
  });
});
