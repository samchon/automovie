import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanJog } from "./prepareHumanJog";
import { prepareHumanSprint } from "./prepareHumanSprint";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanJog", () => {
  test("covers a 6 m straight run slower than a sprint with positive duration and running tracks", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const to = { x: 0, y: 0, z: 6 };
    const jog = prepareHumanJog(motionActionContext(body, { to }));
    const sprint = prepareHumanSprint(motionActionContext(body, { to }));
    assert.ok(jog.end > 0);
    assert.ok(jog.end > sprint.end);
    assert.ok(jog.tracks.length > 0);
    assert.ok(jog.contacts.length > 0);
  });
});
