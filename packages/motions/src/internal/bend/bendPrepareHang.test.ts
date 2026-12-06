import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { bendPrepareHang } from "./bendPrepareHang";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("bendPrepareHang", () => {
  test("widens the unloaded elbow hint laterally outward and mirrors left against right", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const leftNarrow = bendPrepareHang(body, "left", 0)({ posture });
    const leftWide = bendPrepareHang(body, "left", 0.4)({ posture });
    const rightWide = bendPrepareHang(body, "right", 0.4)({ posture });

    // Body faces +Z with left toward +X: widening pushes left elbow farther +X.
    assert.ok(leftWide.x > leftNarrow.x);
    assert.ok(nclose(leftWide.x, -rightWide.x, 1e-9));
    assert.ok(nclose(leftWide.y, rightWide.y, 1e-9));
    assert.ok(nclose(leftWide.z, rightWide.z, 1e-9));
  });
});
