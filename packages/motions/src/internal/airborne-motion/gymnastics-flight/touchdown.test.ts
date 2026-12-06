import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { touchdown } from "./touchdown";

/** Standard gravity, m/s². */
const G: number = 9.80665;

describe("touchdown", () => {
  test("finds the first second a free fall reaches the height, within a tenth of a millisecond", () => {
    // A body dropped from 2 m reaches 0.5 m at sqrt(2 * 1.5 / g).
    const lowest = (t: number): number => 2 - (G * t * t) / 2;
    const exact: number = Math.sqrt((2 * 1.5) / G);
    const t: number = touchdown(0, 1, lowest, 0.5);
    assert.ok(lowest(t) <= 0.5, `${lowest(t)}`);
    assert.ok(t >= exact && t - exact <= 1e-4, `${t} against ${exact}`);
  });

  test("returns the later second of a bracket already within the resolution", () => {
    assert.equal(touchdown(0.25, 0.25 + 5e-5, () => 0, 1), 0.25 + 5e-5);
  });

  test("stops at adjacent seconds where binary64 cannot split the bracket", () => {
    const start: number = 1e12;
    const end: number = start + 2 ** -12;
    // The bracket is narrower than 1e-4 s only after halving to adjacent
    // doubles at this magnitude, whose spacing is 2^-13 s.
    const t: number = touchdown(start, end, (s: number): number => end - s, 0);
    assert.ok(t === end || t === start + 2 ** -13, `${t}`);
  });

  test("halves the bracket only to the resolution", () => {
    let reads: number = 0;
    const lowest = (t: number): number => {
      ++reads;
      return 2 - (G * t * t) / 2;
    };
    touchdown(0, 1, lowest, 0.5);
    assert.equal(reads, Math.ceil(Math.log2(1 / 1e-4)));
  });
});
