import type { IAutoMovieSolidCycle } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleDivide } from "./solidCycleDivide";

const exact = { count: 3, across: (): [number, number] => [0, 0] } as IAutoMovieSolidCycle.IExact;
function cycle(withExact: boolean): IAutoMovieSolidCycle.ICycle {
  return {
    kind: "hole",
    vertices: [0, 1, 2],
    chart: [[0, 0], [1, 0], [0, 1]],
    neighbours: [],
    ...(withExact ? { exact } : {}),
  };
}

describe("solidCycleDivide", () => {
  test("spreads a whole exact boundary over every chord and splits the divided one", () => {
    const c: IAutoMovieSolidCycle.ICycle = cycle(true);
    solidCycleDivide(c, 1);
    const whole = { exact, sense: 1 };
    assert.deepEqual(c.segments, [whole, null, null, whole]);
  });

  test("splits an explicit segment list in place", () => {
    const c: IAutoMovieSolidCycle.ICycle = cycle(false);
    const s = { exact, sense: -1 };
    c.segments = [s, s, null];
    solidCycleDivide(c, 0);
    assert.deepEqual(c.segments, [null, null, s, null]);
  });

  test("leaves a cycle of chords alone", () => {
    const c: IAutoMovieSolidCycle.ICycle = cycle(false);
    solidCycleDivide(c, 1);
    assert.equal(c.segments, undefined);
  });
});
