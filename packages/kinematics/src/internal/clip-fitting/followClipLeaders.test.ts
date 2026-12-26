import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { followClipLeaders } from "./followClipLeaders";
import { orderClipLeaders } from "./orderClipLeaders";

describe("Coordinates that follow others in a rig", (): void => {
  test("one pass gives a chain of followers its values, whatever order states it", (): void => {
    /** A follower that takes twice the value of its leader. */
    const doubles = (leader: number, follower: number): IAutoMovieResolvedRig.ICoupling =>
      ({ type: "table", leader, follower, rows: Float64Array.of(-100, -200, 100, 200) });
    // The last one of the chain is stated first.
    const rig = { couplings: [doubles(2, 3), doubles(0, 1), doubles(1, 2)] } as unknown as IAutoMovieResolvedRig;
    const values: Float64Array = Float64Array.of(5, 0, 0, 0);
    const led = orderClipLeaders(rig);
    assert.deepEqual(led.map(({ follower }) => follower), [1, 2, 3]);
    followClipLeaders(rig, led, values);
    assert.deepEqual([...values], [5, 10, 20, 40]);
  });
});
