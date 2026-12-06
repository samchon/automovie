import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { qclose } from "../../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { prepareStraight } from "./prepareStraight";

describe("prepareStraight", () => {
  test("linearly interpolates ankle positions and slerps rotations from start to end", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const halfRight = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, Math.PI / 2);
    const quarterRight = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, Math.PI / 4);

    const straight = prepareStraight(
      { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: identity },
      { ankle: { x: 0.5, y: 0.12, z: 0.4 }, rotation: halfRight },
    );

    assert.ok(vclose(straight(0).ankle, { x: 0.1, y: 0.08, z: 0 }, 1e-12));
    assert.ok(vclose(straight(0.5).ankle, { x: 0.3, y: 0.1, z: 0.2 }, 1e-12));
    assert.ok(qclose(straight(0.5).rotation, quarterRight, 1e-12));
    assert.ok(vclose(straight(1).ankle, { x: 0.5, y: 0.12, z: 0.4 }, 1e-12));
  });
});
