import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MEASURE_EDGE } from "./HUMAN_MEASURE_EDGE";
import { HUMAN_MEASURE_TABLE } from "./HUMAN_MEASURE_TABLE";
import { HUMAN_STATURE_GROWTH } from "./HUMAN_STATURE_GROWTH";
import type { HumanMeasureName } from "./HumanMeasureName";
import { estimateHumanMeasures } from "./estimateHumanMeasures";
import { holdHumanMeasure } from "./holdHumanMeasure";
import { prepareHumanMeasureLinks } from "./prepareHumanMeasureLinks";
import { shiftHumanMeasure } from "./shiftHumanMeasure";

/** Means of children over their stature, girls and boys apart where the survey tells them so, in millimetres. */
const CHILDREN: Readonly<Partial<Record<HumanMeasureName, readonly (readonly [stature: number, measured: number])[]>>> = {
  // O'Brien and Girshick 1941, girls of 4, 6 and 8 years and boys of 5 and 6.
  cervicaleHeight: [[1043.6, 857.3], [1118.9, 922.1], [1178.1, 975], [1277.1, 1068.9]],
  waistHeight: [[1043.6, 626], [1118.9, 674], [1178.1, 717.1], [1277.1, 800.4]],
  backNeckToWaist: [[1043.6, 239.7], [1118.9, 255.2], [1178.1, 266.4], [1277.1, 279.6]],
  // Snyder et al. 1977, both sexes.
  suprasternaleHeight: [[1014, 784], [1083, 843], [1146, 906], [1212, 964]],
  axillaHeight: [[1014, 720], [1083, 782], [1146, 838], [1212, 889]],
  // Two seated bodies of ADA037547, whose team took none of the surveys above.
  chestCircumference: [[965, 510], [1168, 594]],
  chestDepth: [[965, 129], [1168, 143]],
  bicristalBreadth: [[965, 165], [1168, 198]],
};

/** What a line through all statures may miss of one mean. Each of these means has a standard deviation of 39 to 56. */
const MISS: number = 18;

describe.each(["female", "male"] as const)("the heights of a small %s person", (sex): void => {
  const heights: readonly HumanMeasureName[] =
    ["cervicaleHeight", "sideNeckPointHeight", "suprasternaleHeight", "acromialHeight", "axillaHeight", "waistHeight", "backNeckToWaist"];
  const measures: readonly HumanMeasureName[] = [...Object.keys(HUMAN_STATURE_GROWTH) as HumanMeasureName[], "sideNeckPointHeight", "faceWidth"];
  const [tall, run]: readonly number[] = HUMAN_MEASURE_TABLE[sex].stature;
  const edge: number = tall! - HUMAN_MEASURE_EDGE[sex] * run!;

  test("are those of children", (): void => {
    for (const [name, means] of Object.entries(CHILDREN)) for (const [stature, measured] of means) {
      const { value } = estimateHumanMeasures({ stature }, sex)[name as HumanMeasureName];
      // Someone as tall as an older child may be a small adult as well.
      if (stature < edge - 0.1 * tall!) assert.ok(Math.abs(value - measured) < MISS, `${name} ${value.toFixed(1)} at ${stature}, measured ${measured}`);
    }
  });

  test.each([["of no age", undefined, edge], ["of twelve years", 12, tall!]] as const)("leave the shoulders under the neck and grow without a jump in a person %s", (_, age, end): void => {
    for (let stature: number = 900; stature < end + 20; stature += 10) {
      const [low, high] = [stature, stature + 10].map((one) => estimateHumanMeasures({ stature: one }, sex, age)) as [
        ReturnType<typeof estimateHumanMeasures>, ReturnType<typeof estimateHumanMeasures>];
      for (const name of heights) {
        const gain: number = high[name].value - low[name].value;
        assert.ok(gain > 0 && gain < 15, `${name} gains ${gain.toFixed(2)} from ${stature} to ${stature + 10}`);
      }
      const [nape, side, notch, armpit, waist]: number[] =
        [low.cervicaleHeight, low.sideNeckPointHeight, low.suprasternaleHeight, low.axillaHeight, low.waistHeight].map(({ value }) => value);
      assert.ok(nape! > side! && side! > notch! && notch! > armpit! && armpit! > waist!, `${[nape, side, notch, armpit, waist].join(" ")} at ${stature}`);
      // The tape along the back is no shorter than the height that it spans.
      assert.ok(low.backNeckToWaist.value > nape! - waist! - 1, `${low.backNeckToWaist.value} over ${nape! - waist!} at ${stature}`);
    }
  });

  test("grow with every other measure without a jump", (): void => {
    for (let stature: number = 900; stature < edge + 20; stature += 10) {
      const [low, high] = [stature, stature + 10].map((one) => estimateHumanMeasures({ stature: one }, sex)) as [
        ReturnType<typeof estimateHumanMeasures>, ReturnType<typeof estimateHumanMeasures>];
      for (const name of measures) {
        const share: number = high[name].value / low[name].value - 1;
        assert.ok(share > 0 && share < 0.08, `${name} grows by ${share.toFixed(3)} from ${stature} to ${stature + 10}`);
      }
    }
  });

  test("go over into those of the adults while the person grows", (): void => {
    for (let stature: number = edge; stature < tall! + 20; stature += 10) {
      const [low, high] = [stature, stature + 10].map((one) => estimateHumanMeasures({ stature: one }, sex, 12)) as [
        ReturnType<typeof estimateHumanMeasures>, ReturnType<typeof estimateHumanMeasures>];
      for (const name of measures) {
        const share: number = high[name].value / low[name].value - 1;
        // The lines of a foot and a kneecap end a little over the adults, where a person of that stature stops growing.
        assert.ok(share > -0.005 && share < 0.08, `${name} grows by ${share.toFixed(3)} from ${stature} to ${stature + 10}`);
      }
    }
    for (const name of measures) for (const [stature, age] of [[tall!, 12], [tall! - run!, 18], [tall! - run!, undefined]] as const)
      assert.equal(shiftHumanMeasure(name, sex, stature, age), 0, name);
  });

  test("are those of the adults from the smallest of these on", (): void => {
    for (const stature of [edge + 1e-9, tall!, tall! + run!]) for (const name of measures) assert.equal(shiftHumanMeasure(name, sex, stature), 0, name);
  });
});

test.each([16, 32])("Avoid unused measure coefficients and repeated correlation products for %d queries", (count): void => {
  for (const sex of ["female", "male"] as const) {
    const original = HUMAN_MEASURE_TABLE[sex];
    let reads = 0;
    const measured = (row: readonly number[]): number[] => {
      const items = row.slice();
      row.forEach((value, i) => {
        if (i >= 2) Object.defineProperty(items, i, { get() { ++reads; return value; } });
      });
      return items;
    };
    const table = { ...original, stature: measured(original.stature), chestDepth: measured(original.chestDepth) };
    const links = prepareHumanMeasureLinks(table);
    const height = original.stature[0]!;
    for (let i = 0; i < count; ++i) {
      assert.equal(holdHumanMeasure("stature", height, sex, height, links), height);
      assert.equal(holdHumanMeasure("chestDepth", 600, sex, undefined, links), holdHumanMeasure("chestDepth", 600, sex));
      assert.equal(shiftHumanMeasure("chestDepth", sex, height + i, 30, links), 0);
      assert.equal(shiftHumanMeasure("chestDepth", sex, undefined, 12, links), 0);
    }
    const idle = reads;
    for (let i = 0; i < count; ++i) {
      const tall = height - 60 - i;
      const expected = shiftHumanMeasure("chestDepth", sex, tall, 12);
      assert.notEqual(expected, 0);
      assert.equal(shiftHumanMeasure("chestDepth", sex, tall, 12, links), expected);
      assert.equal(holdHumanMeasure("chestDepth", 600, sex, tall, links), holdHumanMeasure("chestDepth", 600, sex, tall));
    }
    assert.deepEqual([idle, reads - idle], [0, 2 * (original.stature.length - 2)]);
    // Removing the common traits makes the flesh limit independent of stature.
    const row = original.chestDepth.slice();
    const changed = { ...original, chestDepth: row };
    row.fill(0, 2);
    const neutral = prepareHumanMeasureLinks(changed);
    const unclipped = holdHumanMeasure("chestDepth", 600, sex);
    assert.equal(holdHumanMeasure("chestDepth", 600, sex, height - 100, neutral), unclipped);
    const previous = holdHumanMeasure("chestDepth", 600, sex, height - 100, links);
    assert.notEqual(previous, unclipped);
    changed.chestDepth = original.chestDepth.slice();
    const restored = prepareHumanMeasureLinks(changed);
    assert.equal(holdHumanMeasure("chestDepth", 600, sex, height - 100, restored), previous);
    assert.equal(holdHumanMeasure("chestDepth", 600, sex, height - 100, neutral), unclipped);
  }
});
