import type { IAutoMovieMotionHumanObjectPlacementSelection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitHumanObjectPlacement } from "./admitHumanObjectPlacement";

describe("admitHumanObjectPlacement", () => {
  test("tags an untagged floor placement by its missing position", () => {
    assert.deepEqual(admitHumanObjectPlacement({ at: { x: 1, y: 0, z: 2 }, yaw: 0.5 }), {
      at: { x: 1, y: 0, z: 2 },
      yaw: 0.5,
      type: "floor",
    });
  });

  test("tags an untagged rigid placement by its position", () => {
    assert.deepEqual(
      admitHumanObjectPlacement({
        position: { x: 0, y: 0.8, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
      {
        position: { x: 0, y: 0.8, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        type: "rigid",
      },
    );
  });

  test("returns a tagged placement as given", () => {
    const placement: IAutoMovieMotionHumanObjectPlacementSelection = admitHumanObjectPlacement({
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
    });
    assert.equal(admitHumanObjectPlacement(placement), placement);
  });
});
