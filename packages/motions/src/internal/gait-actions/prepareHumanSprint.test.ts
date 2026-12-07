import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanSprint } from "./prepareHumanSprint";
import { prepareHumanWalkAction } from "./prepareHumanWalkAction";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanSprint", () => {
  test("covers a 6 m straight route substantially faster than walking", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const to = { x: 0, y: 0, z: 6 };
    const sprint = prepareHumanSprint(motionActionContext(body, { to }));
    const walk = prepareHumanWalkAction(motionActionContext(body, { to }));
    assert.ok(sprint.end > 0);
    assert.ok(sprint.end < walk.end);
    assert.ok(sprint.tracks.length > 0);
    assert.ok(sprint.contacts.length > 0);
  });
});
