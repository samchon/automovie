import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { duckPrepareBowed } from "./duckPrepareBowed";
import { prepareClearance } from "./prepareClearance";

/** A level underside at a height, its +Y turned down toward the head. */
const lintel = (height: number, x: number = 0): IAutoMovieRigidTransform => ({
  position: { x, y: height, z: 0 },
  rotation: { x: 1, y: 0, z: 0, w: 0 },
});

describe("prepareClearance", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const clearance = prepareClearance(body)(standing);

  test("moves with a level edge's height one for one, and not along it", () => {
    const low: number = clearance(lintel(2));
    assert.ok(nclose(clearance(lintel(2.5)) - low, 0.5, 1e-12));
    assert.ok(nclose(clearance(lintel(2, 4)), low, 1e-12));
  });

  test("puts the crown at the top of a standing adult's head", () => {
    // A standing adult's crown lies within the stature range of adults, 1.4 to 2.1 m.
    const crown: number = 3 - clearance(lintel(3));
    assert.ok(1.4 < crown && crown < 2.1, `crown ${crown}`);
  });

  test("lowers the crown when the spine, neck and head bow", () => {
    const bowed: number = prepareClearance(body)(duckPrepareBowed(standing)(1))(lintel(2));
    assert.ok(bowed > clearance(lintel(2)));
  });
});
