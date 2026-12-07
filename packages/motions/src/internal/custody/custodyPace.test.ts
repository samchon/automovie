import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { custodyPace } from "./custodyPace";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("custodyPace", () => {
  test("preserves unloaded walking speed for zero load and slows monotonically as carried mass rises", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const unloaded = custodyPace(context, { load: 0, speed: 1.3 });
    const light = custodyPace(context, { load: 5, speed: 1.3 });
    const heavy = custodyPace(context, { load: 20, speed: 1.3 });

    assert.equal(unloaded.success, true);
    assert.equal(light.success, true);
    assert.equal(heavy.success, true);
    if (unloaded.success && light.success && heavy.success) {
      assert.ok(nclose(unloaded.speed, 1.3, 1e-9));
      assert.ok(light.speed < unloaded.speed);
      assert.ok(heavy.speed < light.speed);
      assert.ok(heavy.speed > 0);
    }
  });
});
