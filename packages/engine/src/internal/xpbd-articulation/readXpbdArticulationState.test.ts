import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdArticulationState } from "./readXpbdArticulationState";

describe("readXpbdArticulationState", () => {
  test("pairs a body with its spatial inertia about the origin", () => {
    const body = {
      dynamic: true,
      center: { x: 1, y: 0, z: 0 },
      mass: () => 2,
      prepareWorldInertia: () => (v: { x: number; y: number; z: number }) => v,
    } as unknown as AutoMovieEngineXpbdBody;
    const state = readXpbdArticulationState(body, { x: 0, y: 0, z: 0 });
    assert.equal(state.body, body);
    assert.equal(state.own.length, 36);
    // The linear block is the mass; the rotational block gains m (|c|^2 I - c c^T).
    assert.equal(state.own[3 * 6 + 3], 2);
    assert.equal(state.own[0], 1);
    assert.equal(state.own[7], 3);
  });

  test("gives a kinematic body no inertia", () => {
    const body = { dynamic: false } as unknown as AutoMovieEngineXpbdBody;
    assert.deepEqual(readXpbdArticulationState(body, { x: 0, y: 0, z: 0 }).own, new Array<number>(36).fill(0));
  });
});
