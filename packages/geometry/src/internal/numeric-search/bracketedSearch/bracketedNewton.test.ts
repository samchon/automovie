import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bracketedBisection } from "./bracketedBisection";
import { bracketedNewton } from "./bracketedNewton";

interface ICase {
  readonly name: string;
  readonly value: (t: number) => number;
  readonly slope: (t: number) => number;
  readonly bracket: readonly [number, number];
}

const cases: ICase[] = [
  { name: "a cubic", value: (t) => t ** 3 - 0.2, slope: (t) => 3 * t * t, bracket: [0, 1] },
  { name: "a falling cosine", value: Math.cos, slope: (t) => -Math.sin(t), bracket: [0, 3] },
  { name: "a root beside the end", value: (t) => t * (t + 1) - 1e-9, slope: (t) => 2 * t + 1, bracket: [0, 1] },
  { name: "two roots close by", value: (t) => (t - 0.5) * (t - 0.5001), slope: (t) => 2 * t - 1.0001, bracket: [0, 0.50005] },
];

/** The root and how often a search asked for a value. */
function count(search: (asked: () => void) => number): { root: number; reads: number } {
  let reads: number = 0;
  return { root: search(() => void ++reads), reads };
}

describe("bracketedNewton", (): void => {
  for (const { name, value, slope, bracket: [low, high] } of cases)
    test(`finds the root that bisection finds, in few reads: ${name}`, (): void => {
      const rises: boolean = value(low) < 0;
      const newton = count((asked) => bracketedNewton((t) => {
        asked();
        return { value: value(t), slope: slope(t), noise: 4 * Number.EPSILON };
      }, low, high, rises));
      const halved = count((asked) => bracketedBisection((t) => {
        asked();
        return value(t) < 0 === rises;
      }, low, high, (high - low) * 2 ** -59.5, "middle"));
      // Both stand where the value is within its rounding.
      const least: number = Math.min(...[low, high, halved.root].map((t) => Math.abs(slope(t))).filter((s) => s > 0));
      assert.ok(Math.abs(newton.root - halved.root) <= (16 * Number.EPSILON) / Math.min(1, least));
      assert.ok(newton.reads <= 18, `${newton.reads}`);
      assert.ok(halved.reads > 40);
    });

  test("ends where the function is flat at its root, and at the stated resolution", (): void => {
    const flat = count((asked) => bracketedNewton((t) => {
      asked();
      return { value: (t - 0.3) ** 9, slope: 9 * (t - 0.3) ** 8, noise: 0 };
    }, 0, 1, true, 1e-6));
    assert.ok(Math.abs(flat.root - 0.3) <= 1e-5 && flat.reads <= 160);
    const coarse = count((asked) => bracketedNewton((t) => {
      asked();
      return { value: t ** 3 - 0.2, slope: 3 * t * t, noise: 0 };
    }, 0, 1, true, 0.01));
    assert.ok(Math.abs(coarse.root - Math.cbrt(0.2)) <= 0.01 && coarse.reads <= 5);
  });

  test("stays inside the bracket where the slope is zero or points out of it", (): void => {
    const visited: number[] = [];
    const root: number = bracketedNewton((t) => {
      visited.push(t);
      return { value: t < 0.6 ? -1 : t - 0.5, slope: t < 0.6 ? 0 : 1, noise: 0 };
    }, 0, 1, true, 1e-9);
    assert.ok(visited.every((t) => t > 0 && t < 1));
    assert.ok(Math.abs(root - 0.6) <= 1e-8);
  });

  test("does not stop prematurely when a huge slope makes a Newton step tiny far from the root", (): void => {
    // True root is at 0.2, while at t >= 0.5 a sharp kink gives slope 1e8 and value >= 0.3.
    // At the initial midpoint 0.5, |value / slope| = 3e-9 <= resolution / 2 (5e-7),
    // which caused premature return at 0.5 (error 0.3) before certified bracketing.
    const root: number = bracketedNewton(
      (t) =>
        t < 0.5
          ? { value: t - 0.2, slope: 1, noise: 0 }
          : { value: 0.3 + 1e8 * (t - 0.5), slope: 1e8, noise: 0 },
      0,
      1,
      true,
      1e-6,
    );
    assert.ok(Math.abs(root - 0.2) <= 1e-6, `root=${root}`);

    // Flat root (t - 0.3)^9 must also reach the requested resolution 1e-6, not stop 2.4x early.
    const flatRoot: number = bracketedNewton(
      (t) => ({ value: (t - 0.3) ** 9, slope: 9 * (t - 0.3) ** 8, noise: 0 }),
      0,
      1,
      true,
      1e-6,
    );
    assert.ok(Math.abs(flatRoot - 0.3) <= 1e-6, `flatRoot=${flatRoot}`);
  });
});
