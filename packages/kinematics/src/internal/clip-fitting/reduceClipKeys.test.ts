import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { reduceClipKeys } from "./reduceClipKeys";

/** Zero-slope cubic Hermite between two scalar samples. */
function hermite(a: number, b: number, u: number): number {
  const s = u * u * (3 - 2 * u);
  return a + (b - a) * s;
}

/** Exhaustive minimum-size admissible key subset containing `firm` on a small clip. */
function optimalKeyCount(
  firm: readonly number[],
  error: (from: number, to: number, at: number) => number,
): number {
  const required = new Set(firm);
  const last = firm.at(-1)!;
  const free: number[] = [];
  for (let i = firm[0]! + 1; i < last; ++i)
    if (!required.has(i)) free.push(i);
  let best = last - firm[0]! + 1;
  const masks = 1 << free.length;
  for (let mask = 0; mask < masks; ++mask) {
    const subset: number[] = [...firm];
    for (let bit = 0; bit < free.length; ++bit)
      if ((mask & (1 << bit)) !== 0) subset.push(free[bit]!);
    if (subset.length >= best) continue;
    subset.sort((a, b) => a - b);
    let ok = true;
    for (let s = 0; s + 1 < subset.length && ok; ++s) {
      const from = subset[s]!;
      const to = subset[s + 1]!;
      for (let at = from + 1; at < to; ++at) {
        if (error(from, to, at) > 1) {
          ok = false;
          break;
        }
      }
    }
    if (ok) best = subset.length;
  }
  return best;
}

describe("Clip key reduction optimality and work bounds", (): void => {
  test("merges redundant equal-gap splits to match the exhaustive optimal subset oracle", (): void => {
    // Plateau [0, 1, 1, 1, 0]: initial midpoint splits produce [0, 1, 2, 3, 4] with equal unit gaps.
    // Removing key 2 yields [0, 1, 3, 4] with zero interior error, matching the exhaustive optimum.
    const values = [0, 1, 1, 1, 0];
    const tolerance = 0.25;
    const error = (from: number, to: number, at: number): number =>
      Math.abs(hermite(values[from]!, values[to]!, (at - from) / (to - from)) - values[at]!) / tolerance;
    const kept = reduceClipKeys([0, 4], error);
    const minimum = optimalKeyCount([0, 4], error);
    assert.equal(minimum, 4);
    assert.deepEqual(kept, [0, 1, 3, 4]);
    // Positive control: marking key 2 firm forbids removing it.
    assert.deepEqual(reduceClipKeys([0, 2, 4], error), [0, 1, 2, 3, 4]);
  });

  test("matches the exhaustive optimal subset oracle across small step, plateau and ramp shapes", (): void => {
    const shapes: readonly (readonly number[])[] = [
      [0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 1, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 0],
      [0, 0, 0, 1, 1, 1, 1],
    ];
    const tolerance = 0.25;
    for (const values of shapes) {
      const firm = [0, values.length - 1];
      const error = (from: number, to: number, at: number): number =>
        Math.abs(hermite(values[from]!, values[to]!, (at - from) / (to - from)) - values[at]!) / tolerance;
      const kept = reduceClipKeys(firm, error);
      const minimum = optimalKeyCount(firm, error);
      assert.equal(kept.length, minimum, `shape ${values.join(",")}: got ${kept.join(",")}, min ${minimum}`);
      for (let s = 0; s + 1 < kept.length; ++s) {
        for (let at = kept[s]! + 1; at < kept[s + 1]!; ++at)
          assert.ok(error(kept[s]!, kept[s + 1]!, at) <= 1);
      }
    }
  });

  test.each([16, 32])("bounds error probes linearly on smooth and plateau clips of %i spans", (count): void => {
    // Smooth constant clip: every interior sample checked once, zero splits.
    let smoothProbes = 0;
    const smooth = reduceClipKeys([0, count], () => {
      ++smoothProbes;
      return 0;
    });
    assert.deepEqual(smooth, [0, count]);
    assert.equal(smoothProbes, count - 1);

    // Alternating spikes force all keys to remain; equal-gap merge probes stay linear in count.
    let spikeProbes = 0;
    const spikes = reduceClipKeys([0, count], (from, to, at) => {
      ++spikeProbes;
      const actual = at % 2;
      const approx = hermite(from % 2, to % 2, (at - from) / (to - from));
      return Math.abs(approx - actual) / 0.1;
    });
    assert.equal(spikes.length, count + 1);
    assert.ok(spikeProbes <= 6 * count, `expected <= ${6 * count} probes, got ${spikeProbes}`);
  });
});
