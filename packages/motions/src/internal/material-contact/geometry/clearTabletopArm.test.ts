import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";

import type { ITabletopArm } from "./ITabletopArm";
import { clearTabletopArm } from "./clearTabletopArm";

describe("clearTabletopArm", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const sphere: IAutoMoviePhysicalShape = {
    id: "ball",
    material: "skin",
    kind: "sphere",
    radius: 0.05,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
  };

  function arm(bone: "rightHand" | "rightLowerArm", x: number): ITabletopArm {
    return {
      support: { position: { x, y: 0, z: 0 }, rotation: identity },
      palm: {
        point: { x, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        forward: { x: 0, y: 0, z: 1 },
      },
      hand: "rightHand",
      pose: { skeleton: "humanoid", root: null, joints: [] },
      segments: [
        {
          bone,
          pose: { position: { x, y: 0, z: 0 }, rotation: identity },
          shapes: [sphere],
          prepared: undefined,
        },
      ],
    };
  }

  test("rejects forearm overlap at any negative separation while admitting hand-to-hand skin give up to SELF", () => {
    // Two radius-0.05 spheres centered 0.098 m apart have signed distance -0.002 m.
    const mildOverlap = 0.1 - 0.5 * AutoMovieEngineFilmTolerance.SELF;
    assert.equal(
      clearTabletopArm(arm("rightHand", 0), arm("rightHand", mildOverlap)),
      true,
    );
    assert.equal(
      clearTabletopArm(arm("rightLowerArm", 0), arm("rightLowerArm", mildOverlap)),
      false,
    );

    const deepOverlap = 0.1 - 1.5 * AutoMovieEngineFilmTolerance.SELF;
    assert.equal(
      clearTabletopArm(arm("rightHand", 0), arm("rightHand", deepOverlap)),
      false,
    );
  });
});
