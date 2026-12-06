import { AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { objectPrepareClosure } from "./objectPrepareClosure";

describe("objectPrepareClosure", () => {
  test("computes the hand-local prop transform that round-trips through rigid composition", () => {
    const hand: IAutoMovieRigidTransform = {
      position: { x: 0.3, y: 1.1, z: 0.4 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    };
    const prop: IAutoMovieRigidTransform = {
      position: { x: 0.5, y: 1.2, z: 0.1 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
    };

    const local = objectPrepareClosure(hand)(prop);
    // At +90 deg yaw about +Y, world delta (0.2, 0.1, -0.3) maps to hand-local (+0.3, +0.1, +0.2).
    assert.ok(vclose(local.position, { x: 0.3, y: 0.1, z: 0.2 }, 1e-12));

    const recomposed = AutoMovieEngineRigidTransform.compose(hand, local);
    assert.ok(vclose(recomposed.position, prop.position, 1e-12));
    assert.ok(qclose(recomposed.rotation, prop.rotation, 1e-12));
  });
});
