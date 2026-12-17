import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareHumanFootPivotPlacement } from "../../foot-support/prepareHumanFootPivotPlacement";
import { humanFrameForward } from "../crawl/humanFrameForward";
import type { IKneelFootKey } from "./IKneelFootKey";
import { prepareKneelTuckedFoot } from "./prepareKneelTuckedFoot";

describe("prepareKneelTuckedFoot", () => {
  const knee: IAutoMovieVector3 = { x: 0.2, y: 0.06, z: -0.1 };

  test("tucks the foot on its toes straight behind the knee, its ankle a shank from the knee", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const foot: IKneelFootKey | null = prepareKneelTuckedFoot(body, "left")(knee, 0, 0);
    assert.ok(foot);
    assert.equal(foot.heading, 0);
    assert.equal(foot.planted, true);
    assert.ok(foot.pitch < 0, `${foot.pitch}`);
    // The toes extend by the heel's rise up to their 80 degree range.
    assert.equal(foot.toes, Math.min(80, -foot.pitch));
    // Straight behind: no sideways offset from the knee, and behind it.
    assert.ok(Math.abs(foot.at.x - knee.x) <= 1e-12);
    assert.ok(foot.at.z < knee.z);
    // Below the toes' range the toes' joint stays at the flat foot's height.
    if (-foot.pitch <= 80) assert.equal(foot.at.y, 0);
    const ankle: IAutoMovieVector3 = prepareHumanFootPivotPlacement(body, "left", {
      type: "socket",
      socket: "mtp",
    })(foot.at, foot.heading, foot.pitch).ankle;
    const reach: number = Math.hypot(ankle.x - knee.x, ankle.y - knee.y, ankle.z - knee.z);
    assert.ok(Math.abs(reach - body.measure.shank) <= 1e-9, `${reach} vs ${body.measure.shank}`);
  });

  test("turns with the heading the knee points along", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const tuck = prepareKneelTuckedFoot(body, "left");
    const ahead: IKneelFootKey | null = tuck(knee, 0, 0);
    const turned: IKneelFootKey | null = tuck(knee, 90, 0);
    assert.ok(ahead && turned);
    const behind: number = Math.hypot(ahead.at.x - knee.x, ahead.at.z - knee.z);
    const forward: IAutoMovieVector3 = humanFrameForward(90);
    assert.ok(Math.abs(turned.at.x - (knee.x - behind * forward.x)) <= 1e-9);
    assert.ok(Math.abs(turned.at.z - (knee.z - behind * forward.z)) <= 1e-9);
    assert.ok(Math.abs(turned.pitch - ahead.pitch) <= 1e-9);
    assert.equal(turned.heading, 90);
  });

  test("declines a knee above the entire leg and foot", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const tuck = prepareKneelTuckedFoot(body, "right");
    assert.equal(tuck({ ...knee, y: body.measure.shank + body.measure.footLength + 1 }, 0, 0), null);
  });
});
