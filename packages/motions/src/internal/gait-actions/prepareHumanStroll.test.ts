import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanStroll } from "./prepareHumanStroll";
import { prepareHumanWalkAction } from "./prepareHumanWalkAction";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanStroll", () => {
  test("takes longer than a normal walk on the same 3 m route and records foot contacts", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const to = { x: 0, y: 0, z: 3 };
    const stroll = prepareHumanStroll(motionActionContext(body, { to }));
    const normal = prepareHumanWalkAction(motionActionContext(body, { to }));
    assert.ok(stroll.end > normal.end);
    assert.ok(stroll.tracks.length > 0);
    assert.ok(stroll.contacts.length > 0);
  });
});
