import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withSpin } from "./withSpin";

describe("withSpin", (): void => {
  const translation = (t: number): AutoMovieEngineMotionBallistic.IState => ({
    position: { x: t, y: 0, z: 0 },
    velocity: { x: 1, y: 0, z: 0 },
  });

  test("returns the translation reader itself without a spin channel", (): void => {
    assert.equal(withSpin(translation, undefined), translation);
  });

  test("adds the spin read at the same second", (): void => {
    const read = withSpin(translation, (t: number) => ({ x: 0, y: 2 * t, z: 0 }));
    assert.deepEqual(read(3), {
      position: { x: 3, y: 0, z: 0 },
      velocity: { x: 1, y: 0, z: 0 },
      angular: { x: 0, y: 6, z: 0 },
    });
  });
});
