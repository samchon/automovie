import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { oscillatorSettling } from "./oscillatorSettling";

describe("oscillatorSettling", () => {
  test("decays at ζω at or below critical damping", () => {
    assert.ok(nclose(oscillatorSettling({ frequency: 1, damping: 0.5, share: Math.exp(-1) }), 1 / Math.PI, 1e-15));
    assert.ok(nclose(oscillatorSettling({ frequency: 2, damping: 1, share: 0.01 }), Math.log(100) / (4 * Math.PI), 1e-15));
  });

  test("decays at the slow pole ω(ζ − √(ζ² − 1)) above critical damping", () => {
    // ζ = 5/4 leaves the slow pole at ω/2.
    assert.ok(nclose(oscillatorSettling({ frequency: 1, damping: 1.25, share: 0.05 }), Math.log(20) / Math.PI, 1e-14));
  });

  test("never settles without damping", () => {
    assert.equal(oscillatorSettling({ frequency: 1, damping: 0, share: 0.1 }), Infinity);
  });

  test("settles a strongly damped spring on its slow pole", () => {
    // Poles −r and −1/r at angular frequency 1: ζ = (r + 1/r)/2 cancels catastrophically in ζ − √(ζ² − 1).
    const r: number = 2 ** 28;
    const strong = { frequency: 1 / (2 * Math.PI), damping: (r + 1 / r) / 2 };
    assert.ok(nclose(oscillatorSettling({ ...strong, share: 0.02 }) / r, Math.log(50), 1e-12));
  });

  test("refuses a non-positive frequency and a negative damping ratio", () => {
    assert.throws(() => oscillatorSettling({ frequency: 0, damping: 0.5, share: 0.02 }), /frequency 0 Hz/);
    assert.throws(() => oscillatorSettling({ frequency: 2, damping: -0.1, share: 0.02 }), /damping ratio -0.1/);
  });
});
