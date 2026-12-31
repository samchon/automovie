import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryRandom } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { arriveHumanSkinMarks } from "./arriveHumanSkinMarks";

/** The arrivals of one stream of numbers, with the count of the blocks that it drew. */
function arrive(mean: number, until: number, seed: number): { readonly arrivals: number[]; readonly blocks: number } {
  const arrivals: number[] = [];
  let blocks: number = 0;
  arriveHumanSkinMarks(mean, until, (block) => {
    ++blocks;
    return AutoMovieGeometryRandom.philox4x32([block, 0, 0, 0], [seed, 0]).map((word) => (word + 0.5) / 4294967296);
  }, (mark, arrival) => {
    assert.equal(mark, arrivals.length);
    arrivals.push(arrival);
  });
  return { arrivals, blocks };
}

test("a triangle's marks come in one order at every amount, and sooner on a fuller one", (): void => {
  for (let seed: number = 0; seed < 50; ++seed) {
    const { arrivals: whole } = arrive(12, 1, seed);
    assert.ok(whole.every((at, i) => at > (whole[i - 1] ?? 0) && at < 1));
    assert.deepEqual(arrive(12, 0.4, seed).arrivals, whole.filter((at) => at < 0.4));
    const { arrivals: fuller } = arrive(24, 1, seed);
    assert.ok(fuller.length >= whole.length);
    whole.forEach((at, i) => assert.ok(nclose(fuller[i]!, at / 2, 1e-15)));
  }
});

test("the counts of many triangles have the mean, the spread and the empty share of a Poisson law", (): void => {
  const seeds: number = 4000;
  for (const mean of [0.3, 3, 40]) {
    const counts: number[] = Array.from({ length: seeds }, (_, seed) => arrive(mean, 1, seed).arrivals.length);
    const average: number = counts.reduce((sum, count) => sum + count, 0) / seeds;
    const variance: number = counts.reduce((sum, count) => sum + (count - average) * (count - average), 0) / (seeds - 1);
    const none: number = AutoMovieGeometryMath.exp(-mean);
    // Four standard errors; the fourth moment of a Poisson law gives that of the variance.
    assert.ok(nclose(average, mean, 4 * Math.sqrt(mean / seeds)), `mean ${average} of ${mean}`);
    assert.ok(nclose(variance, mean, 4 * Math.sqrt((mean + 2 * mean * mean) / seeds)), `variance ${variance} of ${mean}`);
    assert.ok(nclose(counts.filter((count) => count === 0).length / seeds, none, 4 * Math.sqrt(none * (1 - none) / seeds) + 1e-12));
  }
});

test("a mark costs one number, not a search of the count's distribution", (): void => {
  for (let seed: number = 0; seed < 50; ++seed)
    for (const until of [0.1, 0.5, 1]) {
      const { arrivals, blocks } = arrive(40, until, seed);
      assert.equal(blocks, Math.floor(arrivals.length / 4) + 1);
      // The control: the search that stood here summed the distribution up to a mark 30 times.
      if (arrivals.length > 1) assert.ok(searched(40, arrivals.length) > 4 * blocks);
    }
});

/** Terms of the distribution that 30 halvings for each of `count` marks after the first sum. */
function searched(mean: number, count: number): number {
  let terms: number = 0;
  for (let n: number = 1; n < count; ++n)
    for (let step: number = 0, low: number = 0, high: number = 1; step < 30; ++step) {
      const middle: number = (low + high) / 2;
      let term: number = AutoMovieGeometryMath.exp(-middle * mean);
      let sum: number = term;
      ++terms;
      for (let k: number = 1; k <= n; ++k, ++terms) sum += term *= middle * mean / k;
      if (sum < 0.5) high = middle;
      else low = middle;
    }
  return terms;
}
