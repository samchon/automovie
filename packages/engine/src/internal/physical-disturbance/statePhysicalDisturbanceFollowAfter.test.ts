import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { statePhysicalDisturbanceFollowAfter } from "./statePhysicalDisturbanceFollowAfter";

describe("statePhysicalDisturbanceFollowAfter", () => {
  const piece = (end: number): AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece => ({
    start: 0,
    end,
    phase: "after",
    saturated: false,
    form: { kind: "exp", start: 0, q: { x: 0, z: 0 }, r: { x: 0, z: 0 } },
    errors: [],
    c0: { x: 0, z: 0 },
    capture: (t: number) => ({ position: { x: t, z: 1 }, velocity: { x: 0, z: 0 } }),
    center: (t: number) => ({ x: 2 * t, z: -1 }),
  });
  const state = { xi: { x: 9, z: 9 }, c: { x: 8, z: 8 } };

  test("reads the capture point and centre at a finite piece's end", () => {
    assert.deepEqual(statePhysicalDisturbanceFollowAfter(piece(0.5), state), {
      xi: { x: 0.5, z: 1 },
      c: { x: 1, z: -1 },
    });
  });

  test("keeps the state through an unbounded piece", () => {
    assert.equal(statePhysicalDisturbanceFollowAfter(piece(Infinity), state), state);
  });
});
