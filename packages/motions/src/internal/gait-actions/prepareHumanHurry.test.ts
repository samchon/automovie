import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanHurry } from "./prepareHumanHurry";
import { prepareHumanStroll } from "./prepareHumanStroll";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanHurry", () => {
  test("covers the same straight route faster than a stroll with positive duration and walk tracks", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const to = { x: 0, y: 0, z: 3 };
    const hurry = prepareHumanHurry(motionActionContext(body, { to }));
    const stroll = prepareHumanStroll(motionActionContext(body, { to }));
    assert.ok(hurry.end > 0);
    assert.ok(hurry.end < stroll.end);
    assert.ok(hurry.tracks.length > 0);
    assert.ok(hurry.contacts.length > 0);
  });
});
