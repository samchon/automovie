import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanPlacedWrist } from "../body-placement/prepareHumanPlacedWrist";
import { readGymnasticsWheelLaidHeight } from "./readGymnasticsWheelLaidHeight";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("readGymnasticsWheelLaidHeight", () => {
  test("returns a positive wrist height matching a flat palm laid on the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const height: number = readGymnasticsWheelLaidHeight(body);
    assert.ok(height > 0 && height < 0.15);
    const rightHeight: number = prepareHumanPlacedWrist(body, "right")({
      point: { x: 0, y: 0, z: 0 },
      facing: { x: 0, y: -1, z: 0 },
      forward: { x: 0, y: 0, z: 1 },
    }).y;
    assert.ok(nclose(height, rightHeight, 1e-9));
  });
});
