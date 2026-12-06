import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sweepContactBoundsPairs } from "./sweepContactBoundsPairs";

function box(x0: number, x1: number, z0: number = 0, z1: number = 1): IAutoMovieResolveContactEvents.IBounds {
  return {
    min: { x: x0, y: 0, z: z0 },
    max: { x: x1, y: 1, z: z1 },
  };
}

describe("sweepContactBoundsPairs", () => {
  test("returns undefined when no weapon or no body supplies bounds", () => {
    const weapons = [{ owner: "a" }];
    const bodies = [{ id: "a" }, { id: "b" }];
    assert.equal(
      sweepContactBoundsPairs(weapons, [undefined], bodies, [box(0, 1), box(0, 1)]),
      undefined,
    );
    assert.equal(
      sweepContactBoundsPairs(weapons, [box(0, 1)], bodies, [undefined, undefined]),
      undefined,
    );
  });

  test("culls disjoint and self-owned pairs, keeps touching and unbounded pairs in ascending body order", () => {
    const weapons = [{ owner: "a" }, { owner: "b" }, { owner: "c" }];
    const bodies = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "wall" }];
    const candidates = sweepContactBoundsPairs(
      weapons,
      [box(0, 1), box(5, 6), undefined],
      bodies,
      [box(0, 1), box(1, 2), box(10, 11), undefined],
    );
    assert.deepEqual(candidates, [
      [1, 3],
      [3],
      [0, 1, 3],
    ]);
  });
});
