import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanStroll } from "./prepareHumanStroll";
import { prepareHumanTrudge } from "./prepareHumanTrudge";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanTrudge", () => {
  test("uses shorter steps than a stroll on the same 3 m route, producing at least as many foot contacts", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const to = { x: 0, y: 0, z: 3 };
    const trudge = prepareHumanTrudge(motionActionContext(body, { to }));
    const stroll = prepareHumanStroll(motionActionContext(body, { to }));
    assert.ok(trudge.end > 0);
    assert.ok(trudge.contacts.length >= stroll.contacts.length);
    assert.ok(trudge.tracks.length > 0);
  });
});
