import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IArm } from "./IArm";
import { prepareWrist } from "./prepareWrist";

describe("prepareWrist", () => {
  test("inverts the palm offset in the hand's world orientation to locate the wrist", () => {
    const arm: IArm = {
      shoulder: { x: 0.2, y: 1.4, z: 0 },
      upper: 0.3,
      lower: 0.26,
      outward: { x: 1, y: 0, z: 0 },
      palm: {
        point: { x: 0, y: -0.02, z: 0.08 },
        normal: { x: 0, y: -1, z: 0 },
        forward: { x: 0, y: 0, z: 1 },
      },
      radius: 0.05,
    };
    const read = prepareWrist(arm);
    const identity = AutoMovieEngineQuaternion.identity();
    // Identity hand: wrist = point - palm.point = (1, 1.22, 0.42).
    assert.ok(
      vclose(
        read({ point: { x: 1, y: 1.2, z: 0.5 }, frame: identity, hand: identity }),
        { x: 1, y: 1.22, z: 0.42 },
        1e-12,
      ),
    );
    // 90 deg about +Y maps local +Z to +X, so R * (0, -0.02, 0.08) = (0.08, -0.02, 0).
    const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    assert.ok(
      vclose(
        read({ point: { x: 1, y: 1.2, z: 0.5 }, frame: turn, hand: turn }),
        { x: 0.92, y: 1.22, z: 0.5 },
        1e-12,
      ),
    );
  });
});
