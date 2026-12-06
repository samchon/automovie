import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";
import { mechanismPrepareAlong } from "./mechanismPrepareAlong";

describe("mechanismPrepareAlong", () => {
  const path: AutoMovieEngineMotionPath.IPrepared = {
    length: 100,
    closed: false,
    at: (distance: number): AutoMovieEngineMotionPath.ISample => ({
      distance,
      point: { x: distance, y: 0, z: 0 },
      tangent: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      curvature: { x: 0, y: 0, z: 0 },
    }),
    nearest: (): AutoMovieEngineMotionPath.INearest => {
      throw new Error("unused");
    },
  };

  test("places the part at offset + ratio · value metres of arc", () => {
    const along = mechanismPrepareAlong({ path, ratio: 0.5, offset: 2 });
    assert.deepEqual(along(10), {
      position: { x: 7, y: 0, z: 0 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    });
    assert.deepEqual(mechanismPrepareAlong({ path, ratio: -1 })(3).position, { x: -3, y: 0, z: 0 });
  });
});
