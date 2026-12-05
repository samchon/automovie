import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { shift } from "./shift";

const law: IAutoMovieMotionHumanBalance = {
  by: "trunk",
  from: { event: "start" },
  to: { event: "end" },
  weight: 0.5,
  ramp: { in: 0.1, out: 0.2 },
};

/** Whether a call refuses on the named balance field. */
function refusesOn(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

describe("shift", () => {
  test("requests no shift without a balance parameter", () => {
    assert.equal(shift(undefined, { balance: law }), null);
    assert.equal(shift({}, { balance: law }), null);
  });

  test("fills each absent field from the law and keeps each given one", () => {
    assert.deepEqual(shift({ balance: { by: "hips" } }, { balance: law }), {
      by: "hips",
      weight: 0.5,
      from: { event: "start" },
      to: { event: "end" },
      ramp: { in: 0.1, out: 0.2 },
    });
  });

  test("defaults to a full weight and no ramp when neither names them", () => {
    const resolved = shift({
      balance: { by: "hips", from: { event: "start" }, to: { event: "end" } },
    });
    assert.deepEqual(resolved, {
      by: "hips",
      weight: 1,
      from: { event: "start" },
      to: { event: "end" },
      ramp: { in: 0, out: 0 },
    });
  });

  test("copies the bounds and ramp so the caller's objects stay its own", () => {
    const given: IAutoMovieMotionHumanBalance = {
      by: "hips",
      from: { event: "start" },
      to: { event: "end" },
      ramp: { in: 0, out: 0 },
    };
    const resolved = shift({ balance: given })!;
    assert.notEqual(resolved.from, given.from);
    assert.notEqual(resolved.to, given.to);
    assert.notEqual(resolved.ramp, given.ramp);
  });

  test("refuses a missing part, bound or invalid value in field order", () => {
    const cases: [IAutoMovieMotionHumanBalance, string][] = [
      [{}, "balance.by"],
      [{ by: "hips" }, "balance.from"],
      [{ by: "hips", from: { event: "start" } }, "balance.to"],
    ];
    for (const [balance, axis] of cases)
      assert.throws((): unknown => shift({ balance }), refusesOn(axis));
    const invalid: [IAutoMovieMotionHumanBalance, string][] = [
      [{ weight: -0.01 }, "balance.weight"],
      [{ weight: 1.01 }, "balance.weight"],
      [{ ramp: { in: -1, out: 0 } }, "balance.ramp.in"],
      [{ ramp: { in: 0, out: -1 } }, "balance.ramp.out"],
    ];
    for (const [balance, axis] of invalid)
      assert.throws(
        (): unknown => shift({ balance }, { balance: law }),
        refusesOn(axis),
      );
  });

  test("admits the weight bounds themselves", () => {
    for (const weight of [0, 1])
      assert.equal(
        shift({ balance: { weight } }, { balance: law })!.weight,
        weight,
      );
  });
});
