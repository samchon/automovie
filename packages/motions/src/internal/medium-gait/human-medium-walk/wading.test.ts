import type { IAutoMoviePose } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { assert, test } from "../../../../../../test/src/support/unit";
import { wading } from "./wading";

test("wading", async (t) => {
  const body = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = { skeleton: "human", root: null, joints: [] };

  await t.test("slows the walk more the deeper the water", () => {
    const knee: number = wading(body, pose, 0, 0.5);
    const waist: number = wading(body, pose, 0, 1);
    assert.ok(waist < knee, `${waist} < ${knee}`);
    assert.ok(knee <= 1 && waist > 0);
  });

  await t.test("reads the depth from the ground it stands on", () => {
    assert.equal(wading(body, pose, 0, 1), wading(body, pose, 0, 1));
    assert.ok(wading(body, pose, -0.5, 1) > wading(body, pose, 0, 1));
  });
});
