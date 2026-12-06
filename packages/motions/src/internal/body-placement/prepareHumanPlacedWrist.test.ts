import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanPlacedWrist } from "./prepareHumanPlacedWrist";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanPlacedWrist", () => {
  test("translates rigidly with the target point and mirrors left and right palm offsets symmetrically", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const readLeft = prepareHumanPlacedWrist(body, "left", "palm", "flat");
    const readRight = prepareHumanPlacedWrist(body, "right", "palm", "flat");

    const origin = {
      point: { x: 0, y: 0, z: 0 },
      facing: { x: 0, y: -1, z: 0 },
      forward: { x: 0, y: 0, z: 1 },
    };
    const left0 = readLeft(origin);
    const right0 = readRight(origin);
    // Flat palm facing -Y (floor): wrist sits above the floor (y > 0) and behind fingers (z < 0).
    assert.ok(left0.y > 0);
    assert.ok(left0.z < 0);
    // Left and right hands are mirror images across x = 0.
    assert.ok(nclose(left0.x, -right0.x, 1e-9));
    assert.ok(nclose(left0.y, right0.y, 1e-9));
    assert.ok(nclose(left0.z, right0.z, 1e-9));

    const shift = { x: 0.7, y: 1.1, z: -0.4 };
    const leftShifted = readLeft({ ...origin, point: shift });
    assert.ok(vclose(leftShifted, AutoMovieEngineVector3.add(left0, shift), 1e-12));
  });
});
