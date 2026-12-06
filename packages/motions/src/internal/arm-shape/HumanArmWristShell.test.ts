import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { HumanArmWristShell } from "./HumanArmWristShell";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("HumanArmWristShell", () => {
  test("computes a symmetric positive inner reach radius bounded by the arm length, and zero when lower abduction is unlocked", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const leftSetup = prepareHumanArmSetup(body, "left");
    const rightSetup = prepareHumanArmSetup(body, "right");
    const leftR: number = HumanArmWristShell(leftSetup);
    const rightR: number = HumanArmWristShell(rightSetup);
    const maxArm: number = body.measure.upperArm + body.measure.forearm;

    assert.ok(leftR > 0 && leftR < maxArm);
    assert.ok(nclose(leftR, rightR, 1e-9));

    const freeAbduction = {
      ...rightSetup,
      free: rightSetup.free.map((v, i): boolean => (i === 4 ? true : v)),
    };
    assert.equal(HumanArmWristShell(freeAbduction), 0);
  });
});
