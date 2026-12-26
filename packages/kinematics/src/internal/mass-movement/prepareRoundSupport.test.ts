import { readEveryOrder } from "@automovie/config";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { IBearingQuestion } from "./IBearingQuestion";
import { prepareRoundSupport } from "./prepareRoundSupport";

type Load = Pick<IBearingQuestion, "force" | "twist" | "height">;

/** A square plate of 2 m on level ground. */
const PLATE: IBearingQuestion["contacts"] = [{
  relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 0.5, force: null, share: null, most: null, pull: null, habit: null,
  corners: [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x, y: 0, z }))),
}];

/** An upright load, one that leans within the friction and one that also turns, each at two heights. */
const LOADS: readonly Load[] = [[0, 0], [3, 0], [3, 1]].flatMap(([x, twist]) =>
  [0, 0.5].map((height) => ({ force: { x: x!, y: 10, z: 0 }, twist: twist!, height })));

describe("prepareRoundSupport", (): void => {
  test("the heights of one load share one reading of the bearings", (): void => {
    const original = Balance.prepareSupportOutline;
    let readings: number = 0;
    const spy = vi.spyOn(Balance, "prepareSupportOutline").mockImplementation((props) => {
      const read = original(props);
      return (...load) => {
        ++readings;
        return read(...load);
      };
    });
    try {
      const read = prepareRoundSupport(PLATE, 1e-6, false);
      const regions = [...LOADS, LOADS.at(-1)!].map((load) => read(load));
      // Six loads and one more ask for three pairs of a force and a twist.
      assert.equal(readings, 3);
      // A force that leans by 0.3 presses 0.15 m farther along X half a metre higher.
      const reach = (at: number): number => Math.max(...regions[at]!.corners.map(({ x }) => x));
      for (const [at, expected] of [[0, 1], [1, 1], [2, 1], [3, 1.15]] as const)
        assert.ok(Math.abs(reach(at) - expected) <= 1e-9, `${at}: ${reach(at)}`);
      read(LOADS[0]!);
      assert.equal(readings, 4);
    } finally {
      spy.mockRestore();
    }
  });

  test.each([false, true])("the order of the loads changes no region, with load witnesses %s", (witnesses): void => {
    const { kept, fresh } = readEveryOrder(() => prepareRoundSupport(PLATE, 1e-6, witnesses), LOADS);
    assert.deepEqual(kept, fresh);
  });
});
