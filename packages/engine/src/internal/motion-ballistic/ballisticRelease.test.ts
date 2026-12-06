import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ballisticRelease } from "./ballisticRelease";

describe("ballisticRelease", (): void => {
  test("places the ball at the holder plus its offset, moving with v + w x r", (): void => {
    // w = 2 rad/s about +Z, r = 0.5 m along +X: w x r = (0, 1, 0).
    assert.deepEqual(
      ballisticRelease({ x: 1, y: 2, z: 3 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }, { x: 0.5, y: 0, z: 0 }),
      { position: { x: 1.5, y: 2, z: 3 }, velocity: { x: 4, y: 1, z: 0 } },
    );
  });

  test("adds nothing for an offset along the spin axis", (): void => {
    const state = ballisticRelease({ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, { x: 0, y: 3, z: 0 }, { x: 0, y: 2, z: 0 });
    assert.deepEqual(state.velocity, { x: 1, y: 1, z: 1 });
  });
});
