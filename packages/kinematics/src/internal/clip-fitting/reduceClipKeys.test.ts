import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { reduceClipKeys } from "./reduceClipKeys";

/** Zero-slope cubic Hermite between two scalar samples. */
function hermite(a: number, b: number, u: number): number {
  const s = u * u * (3 - 2 * u);
  return a + (b - a) * s;
}

/** Cubic Hermite with explicit native endpoint slopes. */
function hermiteSloped(a: number, da: number, b: number, db: number, span: number, u: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a +
    (u3 - 2 * u2 + u) * span * da +
    (-2 * u3 + 3 * u2) * b +
    (u3 - u2) * span * db;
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

describe("Clip key reduction optimality, local irreducibility and work bounds", (): void => {
  test("merges redundant equal-gap splits to match the exhaustive optimal subset oracle without duplicating failed probes", (): void => {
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

    // Review P2 counterexample: [0, 1, 0] already failed (0, 2) at index 1 during top-down split.
    // Join passes must not re-probe (0, 2, 1) (total probes must equal 1).
    let spikeProbes = 0;
    const spikeValues = [0, 1, 0];
    const keptSpike = reduceClipKeys([0, 2], (from, to, at) => {
      ++spikeProbes;
      return Math.abs(hermite(spikeValues[from]!, spikeValues[to]!, (at - from) / (to - from)) - spikeValues[at]!) / 0.25;
    });
    assert.deepEqual(keptSpike, [0, 1, 2]);
    assert.equal(spikeProbes, 1, `expected 1 probe on [0,1,0] without duplicate join retries, got ${spikeProbes}`);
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

  test("guarantees admissibility and single-key local irreducibility on greedy counterexamples and native slopes", (): void => {
    // Review P2 counterexample: [0, 7, 14, 27, 34] with zero-slope Hermite and tolerance 0.25.
    // Global minimum is [0, 1, 4] (3 keys), while greedy top-down + local merge yields [0, 2, 3, 4] (4 keys),
    // which is admissible and locally irreducible (removing any single interior key fails).
    const values = [0, 7, 14, 27, 34];
    const error = (from: number, to: number, at: number): number =>
      Math.abs(hermite(values[from]!, values[to]!, (at - from) / (to - from)) - values[at]!) / 0.25;
    assert.equal(optimalKeyCount([0, 4], error), 3);
    const kept = reduceClipKeys([0, 4], error);
    assert.deepEqual(kept, [0, 2, 3, 4]);
    for (let s = 0; s + 1 < kept.length; ++s)
      for (let at = kept[s]! + 1; at < kept[s + 1]!; ++at)
        assert.ok(error(kept[s]!, kept[s + 1]!, at) <= 1);
    for (let k = 1; k + 1 < kept.length; ++k) {
      const a = kept[k - 1]!;
      const b = kept[k + 1]!;
      let fails = false;
      for (let at = a + 1; at < b; ++at) if (error(a, b, at) > 1) fails = true;
      assert.ok(fails, `key ${kept[k]} must not be locally redundant`);
    }

    // Native-derivative Hermite metric: cubic polynomial y(t) = t^3 - 3t^2 + 2t has exact slopes
    // y'(t) = 3t^2 - 6t + 2, so endpoints alone reproduce every interior sample with zero error.
    const poly = (t: number): number => t * t * t - 3 * t * t + 2 * t;
    const polyRate = (t: number): number => 3 * t * t - 6 * t + 2;
    const slopedKept = reduceClipKeys([0, 8], (from, to, at) => {
      const approx = hermiteSloped(
        poly(from / 8), polyRate(from / 8), poly(to / 8), polyRate(to / 8),
        (to - from) / 8, (at - from) / (to - from),
      );
      return Math.abs(approx - poly(at / 8)) / 1e-9;
    });
    assert.deepEqual(slopedKept, [0, 8]);
  });

  test.each([16, 32])("bounds error probes linearly on smooth, quartic and spike clips of %i spans without redundant join retries", (count): void => {
    // Smooth constant clip: every interior sample checked once, zero splits.
    let smoothProbes = 0;
    const smooth = reduceClipKeys([0, count], () => {
      ++smoothProbes;
      return 0;
    });
    assert.deepEqual(smooth, [0, count]);
    assert.equal(smoothProbes, count - 1);

    // Symmetric quartic subdivision proves single-deletion irreducibility on all unproved equal-gap pairs:
    // exact probe count is (count - 1) split/leaf probes + (count / 8 - 1) 1-probe early exits in join,
    // with zero duplicate pair probes and accepted-span probes scaling linearly N -> 2N.
    let quarticProbes = 0;
    const pairProbes = new Map<string, number>();
    const failedPairs = new Set<string>();
    const quarticError = (a: number, b: number, i: number): number => {
      const left = i - a;
      const right = b - i;
      return (left * left * right * right) / 16;
    };
    const quartic = reduceClipKeys([0, count], (a, b, i) => {
      ++quarticProbes;
      const key = `${a}:${b}`;
      pairProbes.set(key, (pairProbes.get(key) ?? 0) + 1);
      const ratio = quarticError(a, b, i);
      if (ratio > 1) failedPairs.add(key);
      return ratio;
    });
    assert.deepEqual(quartic, Array.from({ length: count / 4 + 1 }, (_, i) => 4 * i));
    assert.equal(quarticProbes, count - 1 + (count / 8 - 1));
    assert.equal(failedPairs.size, (count / 4 - 1) + (count / 8 - 1));
    let earlyExits = 0;
    let acceptedProbes = 0;
    for (const [key, probes] of pairProbes) {
      if (failedPairs.has(key)) {
        if (probes === 1) ++earlyExits;
      } else {
        acceptedProbes += probes;
      }
    }
    assert.equal(earlyExits, failedPairs.size, "every failed quartic pair must exit on its first probe");
    assert.equal(acceptedProbes, (3 * count) / 4);
    for (let k = 1; k + 1 < quartic.length; ++k) {
      let fails = false;
      for (let at = quartic[k - 1]! + 1; at < quartic[k + 1]!; ++at)
        if (quarticError(quartic[k - 1]!, quartic[k + 1]!, at) > 1) fails = true;
      assert.ok(fails, `surviving key ${quartic[k]} must be single-deletion irreducible`);
    }

    // Alternating spikes force all keys to remain without duplicate join retries.
    let spikeProbes = 0;
    const spikes = reduceClipKeys([0, count], (from, to, at) => {
      ++spikeProbes;
      const actual = at % 2;
      const approx = hermite(from % 2, to % 2, (at - from) / (to - from));
      return Math.abs(approx - actual) / 0.1;
    });
    assert.equal(spikes.length, count + 1);
    assert.ok(spikeProbes <= 2 * count + 16, `expected <= ${2 * count + 16} probes, got ${spikeProbes}`);
  });

  test("rejects NaN error ratios in both split and join passes", (): void => {
    // Minimal negative control: forward join probes (0, 2, 1) which returns NaN.
    // NaN must not be admitted as <= 1, so key 1 must remain kept.
    const forward = reduceClipKeys([0, 3], (from, to) => (from === 0 && to === 2 ? 0 / 0 : 2));
    assert.deepEqual(forward, [0, 1, 2, 3]);

    // Reverse-pass negative control: backward join probes (1, 3, 2) which returns NaN.
    const backward = reduceClipKeys([0, 3], (from, to) => (from === 1 && to === 3 ? 0 / 0 : 2));
    assert.deepEqual(backward, [0, 1, 2, 3]);
  });

  test("merges nonzero equal-half-error witness when combined span improves error and rejects incompatible center derivatives (#8487)", (): void => {
    // Issue #8487 comment 8159345916 witness: integer times 0..8, zero slopes, fixed endpoints [0, 8],
    // tolerance 0.25, values [10, 5, 0, 0.3125, 1, 1.6875, 2, 6, 10].
    // Spans [2, 4] and [4, 6] each miss by 0.1875 (ratio 0.75 <= 1), while [2, 6] fits samples 3, 4, 5 exactly.
    const values = [10, 5, 0, 0.3125, 1, 1.6875, 2, 6, 10];
    const tolerance = 0.25;
    const sampleError = (from: number, to: number, at: number): number =>
      Math.abs(hermite(values[from]!, values[to]!, (at - from) / (to - from)) - values[at]!) / tolerance;
    assert.equal(sampleError(2, 4, 3), 0.75);
    assert.equal(sampleError(4, 6, 5), 0.75);
    assert.equal(sampleError(2, 6, 3), 0);
    assert.equal(sampleError(2, 6, 4), 0);
    assert.equal(sampleError(2, 6, 5), 0);

    let witnessCalls = 0;
    const witnessKept = reduceClipKeys([0, 8], (from, to, at) => {
      ++witnessCalls;
      return sampleError(from, to, at);
    });
    const witnessOptimal = optimalKeyCount([0, 8], sampleError);
    assert.equal(witnessOptimal, 4);
    assert.deepEqual(witnessKept, [0, 2, 6, 8]);
    assert.equal(witnessKept.length, witnessOptimal);
    // Record retained keys and callback work separately against zero-error control.
    const zeroControlValues = [0, 0.3125, 1, 1.6875, 2];
    let zeroControlCalls = 0;
    const zeroControlKept = reduceClipKeys([0, 4], (from, to, at) => {
      ++zeroControlCalls;
      return Math.abs(hermite(zeroControlValues[from]!, zeroControlValues[to]!, (at - from) / (to - from)) - zeroControlValues[at]!) / tolerance;
    });
    assert.deepEqual(zeroControlKept, [0, 4]);
    assert.equal(zeroControlCalls, 3);
    assert.ok(witnessCalls <= 16, `expected <= 16 probes on 9-sample witness, got ${witnessCalls}`);

    // Fixed-key control: pinning key 4 prevents dropping it.
    assert.deepEqual(reduceClipKeys([0, 4, 8], sampleError), [0, 2, 4, 6, 8]);

    // Continuous derivative contract control: on [2, 6] the cubic slope at t = 4 is 0.75, while an
    // explicit zero slope at t = 4 gives Bernstein inner control error 1 * 0.75 / 3 = 0.25 > 0.125 (half tol).
    // A sample fit alone must not drop key 4 when the continuous derivative error exceeds the contract.
    const halfTolerance = tolerance / 2;
    const continuousError = (from: number, to: number, at: number): number => {
      const span = to - from;
      const u = (at - from) / span;
      const sampleMiss = Math.abs(hermite(values[from]!, values[to]!, u) - values[at]!);
      const cubicSlope = (6 * u * (1 - u) * (values[to]! - values[from]!)) / span;
      const continuousMiss = sampleMiss + Math.abs(cubicSlope) / 3;
      return Math.max(sampleMiss / tolerance, continuousMiss / halfTolerance);
    };
    const continuousKept = reduceClipKeys([0, 8], continuousError);
    assert.ok(continuousKept.includes(4), `expected continuous contract to retain key 4, got ${continuousKept.join(",")}`);

    // Below-ceiling smooth quartic (0.9x) probes only the (count / 8 - 1) unfailed equal-gap
    // midpoints once each (center-first) and retains exact keys.
    for (const count of [16, 32]) {
      let scaledCalls = 0;
      const scaledKeys = reduceClipKeys([0, count], (a, b, i) => {
        ++scaledCalls;
        const left = i - a;
        const right = b - i;
        return 0.9 * (left * left * right * right) / 16;
      });
      assert.deepEqual(scaledKeys, Array.from({ length: count / 4 + 1 }, (_, i) => 4 * i));
      assert.equal(scaledCalls, count - 1 + (count / 8 - 1));
    }

    // Saturated-leaf witness (tolerance = 0.1875): both halves [2, 4] and [4, 6] hit ratio === 1,
    // yet [2, 6] fits samples 3, 4, 5 with zero error. Saturated leaves must not block proving (2, 6),
    // so the sample-only callback matches optimalKeyCount === 4 and guarantees single-deletion irreducibility.
    const tightError = (from: number, to: number, at: number): number =>
      Math.abs(hermite(values[from]!, values[to]!, (at - from) / (to - from)) - values[at]!) / 0.1875;
    assert.equal(tightError(2, 4, 3), 1);
    assert.equal(tightError(4, 6, 5), 1);
    assert.equal(optimalKeyCount([0, 8], tightError), 4);
    const tightKept = reduceClipKeys([0, 8], tightError);
    assert.deepEqual(tightKept, [0, 2, 6, 8]);
    for (let k = 1; k + 1 < tightKept.length; ++k) {
      let fails = false;
      for (let at = tightKept[k - 1]! + 1; at < tightKept[k + 1]!; ++at)
        if (tightError(tightKept[k - 1]!, tightKept[k + 1]!, at) > 1) fails = true;
      assert.ok(fails, `key ${tightKept[k]} must remain single-deletion irreducible`);
    }
  });
});
