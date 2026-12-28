import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { countOutlines } from "../test/countOutlines";
import type { IBearingQuestion } from "./IBearingQuestion";
import { prepareRoundSupport } from "./prepareRoundSupport";

type Load = Pick<IBearingQuestion, "force" | "twist" | "height">;

/** A square plate of 2 m on level ground. */
const PLATE: IBearingQuestion["contacts"] = [{
  relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 0.5, force: null, share: null, most: null, pull: null, habit: null,
  corners: [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x, y: 0, z }))),
}];

/** Two level plates at different heights so every load exercises the general round-cone trace. */
const STEPPED: IBearingQuestion["contacts"] = [
  ...PLATE,
  {
    ...PLATE[0]!,
    relation: 1,
    corners: [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) => ({ x, y: 0.2, z }))),
  },
];

/** An upright load, one that leans within the friction and one that also turns, each at two heights. */
const LOADS: readonly Load[] = [[0, 0], [3, 0], [3, 1]].flatMap(([x, twist]) =>
  [0, 0.5].map((height) => ({ force: { x: x!, y: 10, z: 0 }, twist: twist!, height })));

describe("prepareRoundSupport", (): void => {
  test("the heights of one load share one reading of the bearings", (): void => {
    const read = prepareRoundSupport(PLATE, 1e-6, false);
    const { value: regions, outlines, proved } = countOutlines(() =>
      [...LOADS, LOADS.at(-1)!].map((load) => read(load)));
    // On one coplanar plate, the two twist-free loads take the 0-LP coplanar hull fast path,
    // leaving one traced round-cone outline for the twisting pair across both heights.
    assert.deepEqual([outlines, proved], [1, 0]);
    // A force that leans by 0.3 presses 0.15 m farther along X half a metre higher.
    const reach = (at: number): number => Math.max(...regions[at]!.corners.map(({ x }) => x));
    for (const [at, expected] of [[0, 1], [1, 1], [2, 1], [3, 1.15]] as const)
      assert.ok(Math.abs(reach(at) - expected) <= 1e-9, `${at}: ${reach(at)}`);
    assert.equal(countOutlines(() => read(LOADS[0]!)).outlines, 0);

    // On non-coplanar contacts, six loads and one repeat ask for exactly three traced outlines.
    const readStepped = prepareRoundSupport(STEPPED, 1e-6, false);
    const stepped = countOutlines(() =>
      [...LOADS, LOADS.at(-1)!].map((load) => readStepped(load)));
    assert.deepEqual([stepped.outlines, stepped.proved], [3, 0]);
    assert.equal(countOutlines(() => readStepped(LOADS[0]!)).outlines, 1);
  });

  test.each([false, true])("the order of the loads changes no region, with load witnesses %s", (witnesses): void => {
    const { kept, fresh } = readEveryOrder(() => prepareRoundSupport(PLATE, 1e-6, witnesses), LOADS);
    assert.deepEqual(kept, fresh);
  });
});
