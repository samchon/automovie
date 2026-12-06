import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareDecodeHumanArm } from "./prepareDecodeHumanArm";
import { prepareEncodeHumanArm } from "./prepareEncodeHumanArm";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareEncodeHumanArm", () => {
  test("encodes in-range clinical triples to 9 coordinates that decode back to the same arm and clamps out-of-range joints", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const setup = prepareHumanArmSetup(body, "right");
    const encode = prepareEncodeHumanArm(setup);
    const decode = prepareDecodeHumanArm(setup);

    const arm: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [25, 18, -12],
      lower: [45, 0, 10],
      hand: [8, -5, 0],
    };
    const encoded: number[] = encode(arm);
    assert.equal(encoded.length, 9);
    const roundTrip = decode(encoded);
    for (let i: number = 0; i < 3; ++i) {
      assert.ok(nclose(roundTrip.upper[i]!, arm.upper[i]!, 1e-4));
      assert.ok(nclose(roundTrip.lower[i]!, arm.lower[i]!, 1e-6));
      assert.ok(nclose(roundTrip.hand[i]!, arm.hand[i]!, 1e-6));
    }

    // Out-of-range elbow hyperextension is clamped on entry.
    const clamped: number[] = encode({
      upper: [0, 0, 0],
      lower: [-90, 0, 0],
      hand: [0, 0, 0],
    });
    assert.ok(clamped[3]! > -90);
  });
});
