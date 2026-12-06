import type { IAutoMovieAffordance } from "@automovie/interface";

import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { prepareHumanAidWalkGripTarget } from "./prepareHumanAidWalkGripTarget";

describe("prepareHumanAidWalkGripTarget", () => {
  test("places grip point along local +Z, rotates approach normal around +Z, and halves aperture into radius", () => {
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const handle: IAutoMovieAffordance = {
      id: "grip",
      kind: "handle",
      aperture: 0.036,
      frame: {
        translation: { x: 0, y: 0.85, z: 0.04 },
        rotation: identity,
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
    };

    const target = prepareHumanAidWalkGripTarget(handle, 0.02, -90)({
      position: { x: -0.22, y: 0, z: 0.1 },
      rotation: identity,
    });

    assert.ok(target.radius !== undefined && nclose(target.radius, 0.018, 1e-12));
    assert.ok(vclose(target.point, { x: -0.22, y: 0.85, z: 0.16 }, 1e-12));
    // Rotating +Y by -90 deg about +Z yields (+1, 0, 0).
    assert.ok(vclose(target.normal, { x: 1, y: 0, z: 0 }, 1e-12));
    assert.ok(target.axis !== undefined && vclose(target.axis, { x: 0, y: 0, z: 1 }, 1e-12));
    assert.equal("reinPalm" in target, false);
  });
});
