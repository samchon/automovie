import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { orderedMinimum } from "./orderedMinimum";

interface ICandidate {
  x: number;
  cost: number;
}

describe("orderedMinimum", () => {
  const probe = (x: number): ICandidate => ({ x, cost: (x - 0.3) ** 2 });

  test("returns the best probed candidate of a unimodal order", () => {
    const best: ICandidate = orderedMinimum<ICandidate>({
      probe,
      better: (a: ICandidate, b: ICandidate): boolean => a.cost < b.cost,
      value: (c: ICandidate): number => c.cost,
      low: 0,
      high: 1,
      tolerance: 1e-9,
    });
    assert.ok(Math.abs(best.x - 0.3) <= 1e-8, `${best.x}`);
  });

  test("follows the order, not the fitted value, when they disagree", () => {
    // The value is flat, so only the order's ranking toward 0.8 can guide it.
    const best: ICandidate = orderedMinimum<ICandidate>({
      probe: (x: number): ICandidate => ({ x, cost: Math.abs(x - 0.8) }),
      better: (a: ICandidate, b: ICandidate): boolean => a.cost < b.cost,
      value: (): number => 0,
      low: 0,
      high: 1,
      tolerance: 1e-6,
    });
    assert.ok(Math.abs(best.x - 0.8) <= 1e-5, `${best.x}`);
  });

  test("probes inside the interval until its width is reached and refuses a nonpositive tolerance", () => {
    const xs: number[] = [];
    // A flat value gives no parabola, so each probe takes a golden share of the
    // interval. A width of 1e-20 then needs about 96 of them.
    const best: ICandidate = orderedMinimum<ICandidate>({
      probe: (x: number): ICandidate => (xs.push(x), { x, cost: x }),
      better: (a: ICandidate, b: ICandidate): boolean => a.cost < b.cost,
      value: (): number => 0,
      low: 1,
      high: 0,
      tolerance: 1e-20,
    });
    assert.ok(best.x < 1e-19, `${best.x}`);
    assert.ok(xs.length > 64 && xs.every((x: number): boolean => x > 0 && x < 1), `${xs.length}`);
    assert.throws(() =>
      orderedMinimum<ICandidate>({ probe, better: () => false, value: () => 0, low: 0, high: 1, tolerance: 0 }),
    );
  });
});
