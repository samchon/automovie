import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ArmFitInput } from "../arm-pose-planning/ArmFitInput";
import { sameHumanArmFitInput } from "./sameHumanArmFitInput";

describe("sameHumanArmFitInput", () => {
  const record = (x: ArmFitInput): ArmFitInput => ({
    type: "record",
    entries: [
      { name: "point", value: { type: "list", entries: [1, x, 3] } },
      { name: "side", value: "left" },
    ],
  });

  test("matches equal primitives and equal nested records field by field", () => {
    assert.equal(sameHumanArmFitInput(0.5, 0.5), true);
    assert.equal(sameHumanArmFitInput(record(2), record(2)), true);
  });

  test("tells apart a changed nested value, a renamed field and a changed kind", () => {
    assert.equal(sameHumanArmFitInput(record(2), record(2.5)), false);
    assert.equal(
      sameHumanArmFitInput(
        { type: "record", entries: [{ name: "a", value: 1 }] },
        { type: "record", entries: [{ name: "b", value: 1 }] },
      ),
      false,
    );
    assert.equal(
      sameHumanArmFitInput({ type: "list", entries: [] }, { type: "record", entries: [] }),
      false,
    );
  });

  test("never reuses a fit for a re-laid knot without an input", () => {
    assert.equal(sameHumanArmFitInput(null, undefined), false);
    assert.equal(sameHumanArmFitInput({ type: "list", entries: [] }, undefined), false);
  });

  test("matches null with null, as the same field order and value", () => {
    assert.equal(sameHumanArmFitInput(null, null), true);
  });
});
