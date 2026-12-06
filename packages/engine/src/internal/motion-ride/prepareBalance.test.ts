import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareBalance } from "./prepareBalance";

describe("prepareBalance", () => {
  const root: IAutoMovieRigidTransform = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

  test("tilts up along the resultant of gravity and the horizontal acceleration", () => {
    const result = prepareBalance(1, 9.8)(root, { x: 9.8, y: 0, z: 0 });
    assert.ok(nclose(result.angle, 45, 1e-13));
    assert.equal(result.root, root);
    const up = AutoMovieEngineQuaternion.rotateVector(result.lean, { x: 0, y: 1, z: 0 });
    assert.ok(vclose(up, { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }, 1e-15));
    const back = prepareBalance(1, 9.8)(root, { x: 0, y: 0, z: -9.8 });
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(back.lean, { x: 0, y: 1, z: 0 }), { x: 0, y: Math.SQRT1_2, z: -Math.SQRT1_2 }, 1e-15));
  });

  test("scales the lean angle by the share and ignores vertical acceleration", () => {
    const result = prepareBalance(0.5, 9.8)(root, { x: 0, y: 100, z: 9.8 * Math.sqrt(3) });
    assert.ok(nclose(result.angle, 30, 1e-13));
  });

  test("stays level without a share or without horizontal acceleration", () => {
    for (const [share, x] of [[0, 3], [1, 0]] as const) {
      const result = prepareBalance(share, 9.8)(root, { x, y: 5, z: 0 });
      assert.equal(result.angle, 0);
      assert.deepEqual(result.lean, { x: 0, y: 0, z: 0, w: 1 });
    }
  });
});
