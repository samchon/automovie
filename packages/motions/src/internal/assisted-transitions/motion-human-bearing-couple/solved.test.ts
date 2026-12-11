import assert from "node:assert/strict";
import { test } from "vitest";
import { captureRefusal } from "../../test/motions/captureRefusal";
import { solved } from "./solved";
import { createHumanMotionAbort, isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

const refuse = (axis: string) => (): never => {
  throw createHumanMotionAbort({ kind: "reach", axis, value: 3, reason: "r", fix: "f" });
};

test("returns the solution", () => {
  assert.equal(solved((): number => 4), 4);
});

test("names a carry refusal on the key's holds and a mass refusal on the extra load, keeping the rest of it", () => {
  for (const [axis, renamed] of [
    ["carry", "key.holds"],
    ["mass", "extra"],
  ] as const) {
    const refusal = captureRefusal(isHumanMotionAbort, () => solved(refuse(axis)));
    assert.equal(refusal?.axis, renamed);
    assert.equal(refusal?.kind, "reach");
    assert.equal(refusal?.value, 3);
    assert.equal(refusal?.feasible, null);
    assert.equal(refusal?.reason, "r");
  }
});

test("passes other refusals and errors through unchanged", () => {
  const error = new Error("other");
  assert.throws(() => solved(refuse("elbow")), (thrown: unknown): boolean => isHumanMotionAbort(thrown) && thrown.axis === "elbow");
  assert.throws(
    () =>
      solved((): never => {
        throw error;
      }),
    (thrown: unknown): boolean => thrown === error,
  );
});
