import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanSwagger } from "./prepareHumanSwagger";
import { prepareHumanWalkAction } from "./prepareHumanWalkAction";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanSwagger", () => {
  test("walks at the normal pace duration with carriage tracks on a 3 m route", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const to = { x: 0, y: 0, z: 3 };
    const swagger = prepareHumanSwagger(motionActionContext(body, { to }));
    const normal = prepareHumanWalkAction(motionActionContext(body, { to }));
    assert.ok(swagger.end > 0);
    assert.ok(Math.abs(swagger.end - normal.end) < 0.5);
    assert.ok(swagger.tracks.length > 0);
    assert.ok(swagger.contacts.length > 0);
  });
});
