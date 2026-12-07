
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { crutchStairsFlightResolve } from "./crutchStairsFlightResolve";
import { prepareCrutchStairsFlightArrived } from "./prepareCrutchStairsFlightArrived";

describe("prepareCrutchStairsFlightArrived", () => {
  test("counts treads passed at step start going up and at step midpoint going down", () => {
    const up = crutchStairsFlightResolve(
      { left: "crutchL", right: "crutchR", count: 2, duration: 2.0, direction: "up" },
      0.9,
      0.26,
    );
    // Up openings: ready + i * step = [0.5, 2.5]
    const upArrived = prepareCrutchStairsFlightArrived(up);
    assert.equal(upArrived(0.49), 0);
    assert.equal(upArrived(0.5), 0);
    assert.equal(upArrived(0.51), 1);
    assert.equal(upArrived(2.51), 2);

    const down = crutchStairsFlightResolve(
      { left: "crutchL", right: "crutchR", count: 2, duration: 2.0, direction: "down" },
      0.9,
      0.26,
    );
    // Down openings: ready + i * step + 0.5 * step = [1.5, 3.5]
    const downArrived = prepareCrutchStairsFlightArrived(down);
    assert.equal(downArrived(1.4), 0);
    assert.equal(downArrived(1.6), 1);
    assert.equal(downArrived(3.6), 2);
  });
});
