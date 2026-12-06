import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { inverseJet } from "./inverseJet";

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
    // ds/dx * dx/ds = 1 at s = 1 of [0, 4]: sqrt(3) * (1 / sqrt(3)).
    const [ds] = inverseJet({ type: "angle", bottom: 0, top: 4 }, 1)!;
    assert.ok(Math.abs(ds * (1 / Math.sqrt(3)) - 1) < 1e-15);
  });
});
