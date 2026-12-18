import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { minimizeSmooth } from "./minimizeSmooth";
import { searchWolfeStep } from "./searchWolfeStep";

describe("minimizeSmooth", () => {
  it("finds the floor of Rosenbrock's valley from his own start", () => {
    const found = minimizeSmooth(([x, y]) => ({
      value: 100 * (y! - x! * x!) ** 2 + (1 - x!) ** 2,
      gradient: [-400 * x! * (y! - x! * x!) - 2 * (1 - x!), 200 * (y! - x! * x!)],
    }), [-1.2, 1]);
    assert.ok(found && found.every((value) => nclose(value, 1, 1e-4)), `${found}`);
  });

  it("stays at a guess that is level already and refuses an endless fall", () => {
    assert.deepEqual(
      minimizeSmooth(([x]) => ({ value: x! ** 2, gradient: [2 * x!] }), [0]), [0]);
    assert.equal(minimizeSmooth(() => ({ value: NaN, gradient: [NaN] }), [0]), null);
    assert.equal(minimizeSmooth(([x]) => ({ value: -x!, gradient: [-1] }), [0]), null);
  });
});

describe("searchWolfeStep", () => {
  it("meets both conditions on the trials of Moré and Thuente", () => {
    // Their first function, for b = 2, least at the root of 2, from steps far off.
    const sample = (a: number) => ({ value: -a / (a * a + 2), slope: (a * a - 2) / (a * a + 2) ** 2 });
    for (const first of [1e-3, 1e-1, 10, 1000]) {
      const step = searchWolfeStep(sample, sample(0), first)!;
      assert.ok(sample(step).value <= sample(0).value + 1e-4 * step * sample(0).slope);
      assert.ok(Math.abs(sample(step).slope) <= 0.9 * Math.abs(sample(0).slope));
    }
  });

  it("finds no step uphill", () => {
    assert.equal(searchWolfeStep((a) => ({ value: a, slope: 1 }), { value: 0, slope: 1 }, 1), null);
  });
});
