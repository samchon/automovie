import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanBendChain } from "./IHumanBendChain";
import { prepareHumanBendChain } from "./prepareHumanBendChain";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanBendChain", () => {
  test("prepares symmetric left and right arm chains whose span equals upperArm + forearm", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const trunk = prepareHumanBendTrunk(body, false)({
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
    });
    const left: IHumanBendChain | null = prepareHumanBendChain(body, "left")(trunk);
    const right: IHumanBendChain | null = prepareHumanBendChain(body, "right")(trunk);

    assert.ok(left !== null);
    assert.ok(right !== null);
    const expectedSpan: number = body.measure.upperArm + body.measure.forearm;
    assert.ok(Math.abs(left.span - expectedSpan) < 1e-3);
    assert.ok(Math.abs(right.span - expectedSpan) < 1e-3);
    assert.ok(Math.abs(left.shoulder.x + right.shoulder.x) < 1e-6);
    assert.ok(Math.abs(left.shoulder.y - right.shoulder.y) < 1e-6);
    assert.ok(Math.abs(left.shoulder.z - right.shoulder.z) < 1e-6);
  });
});
