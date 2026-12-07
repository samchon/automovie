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
import { prepareSolveHumanArmShoulder } from "./prepareSolveHumanArmShoulder";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareDecodeHumanArm", () => {
  test("recovers neutral zero triples at origin coordinates and agrees with an explicitly supplied shoulder rotation", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const setup = prepareHumanArmSetup(body, "left");
    const encode = prepareEncodeHumanArm(setup);
    const decode = prepareDecodeHumanArm(setup);
    const shoulder = prepareSolveHumanArmShoulder(setup);

    const neutral = decode(
      encode({
        upper: [0, 0, 0],
        lower: [0, 0, 0],
        hand: [0, 0, 0],
      }),
    );
    for (const triple of [neutral.upper, neutral.lower, neutral.hand])
      for (const angle of triple) assert.ok(nclose(angle, 0, 1e-6));

    const arm: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [35, 20, 15],
      lower: [60, 0, -15],
      hand: [-10, 5, 0],
    };
    const coords = encode(arm);
    const implicit = decode(coords);
    const explicit = decode(coords, shoulder(coords));
    for (let i: number = 0; i < 3; ++i) {
      assert.ok(nclose(implicit.upper[i]!, explicit.upper[i]!, 1e-12));
      assert.ok(nclose(implicit.lower[i]!, explicit.lower[i]!, 1e-12));
      assert.ok(nclose(implicit.hand[i]!, explicit.hand[i]!, 1e-12));
    }
  });
});
