import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { inverseJet } from "./inverseJet";
import { jet } from "./jet";

describe("inverseJet", () => {
  test("is the identity without a map", () => {
    assert.deepEqual(inverseJet(undefined, 1), [1, 0]);
  });

  test("differentiates s = pole +/- x^2 including the pole limit", () => {
    // ds/dx = 2 x = 2 sqrt(d) and d2s/dx2 = +/-2.
    assert.deepEqual(inverseJet({ type: "root", pole: 1, end: "bottom" }, 5), [4, 2]);
    assert.deepEqual(inverseJet({ type: "root", pole: 1, end: "top" }, -3), [4, -2]);
    assert.deepEqual(inverseJet({ type: "root", pole: 1, end: "bottom" }, 1), [0, 2]);
  });

  test("differentiates the angle inverse and stays finite at its ends", () => {
    // s = bottom + span sin^2(x / 2): ds/dx = sqrt(ab), d2s/dx2 = (b - a) / 2.
    const angle = { type: "angle" as const, bottom: 0, top: 8 };
    assert.deepEqual(inverseJet(angle, 4), [4, 0]);
    assert.deepEqual(inverseJet(angle, 0), [0, 4]);
    assert.deepEqual(inverseJet(angle, 8), [0, -4]);
  });

  test("is absent outside the square roots' domain", () => {
    assert.equal(inverseJet({ type: "root", pole: 1, end: "bottom" }, 0), null);
    assert.equal(inverseJet({ type: "angle", bottom: 0, top: 4 }, 5), null);
  });

  test("inverts jet by the chain rule", () => {
    // x(s(x)) = x, so x' s' = 1 and x'' s'^2 + x' s'' = 0.
    for (const parameter of [
      { type: "angle", bottom: 0, top: 5 },
      { type: "root", pole: 0, end: "bottom" },
      { type: "root", pole: 2, end: "top" },
    ] as const) {
      const [ds, dds] = inverseJet(parameter, 1)!;
      const [dx, ddx] = jet(parameter, 1)!;
      assert.equal(dx * ds, 1);
      assert.equal(ddx * ds * ds + dx * dds, 0);
    }
  });
});
