import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanObjectFrame } from "./prepareHumanObjectFrame";

describe("prepareHumanObjectFrame", () => {
  test("converts floor yaw placements into +Y rotations and preserves explicit rigid transforms", () => {
    const readFrame = prepareHumanObjectFrame();

    const floor = readFrame({ at: { x: 2, y: 0.1, z: -3 }, yaw: 90 });
    assert.ok(vclose(floor.position, { x: 2, y: 0.1, z: -3 }, 1e-12));
    assert.ok(
      qclose(
        floor.rotation,
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
        1e-12,
      ),
    );

    const rot = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(35);
    const rigid = readFrame({ position: { x: -1, y: 0.5, z: 4 }, rotation: rot });
    assert.ok(vclose(rigid.position, { x: -1, y: 0.5, z: 4 }, 1e-12));
    assert.ok(qclose(rigid.rotation, rot, 1e-12));
  });
});
