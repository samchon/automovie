import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTrunkHeadClearance } from "./prepareTrunkHeadClearance";

describe("prepareTrunkHeadClearance", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const forehead = body.surfaces.regions.forehead;

  test("binds nothing for a point off the head", () => {
    assert.equal(prepareTrunkHeadClearance(context, body.surfaces.regions.sternum, { type: "site", entity: "b", site: "forehead" }), undefined);
  });

  test("binds nothing for a target other than another performer's site", () => {
    assert.equal(
      prepareTrunkHeadClearance(context, forehead, { type: "world", transform: { position: { x: 0, y: 1.6, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }),
      undefined,
    );
    assert.equal(prepareTrunkHeadClearance(context, forehead, { type: "site", entity: context.subject, site: "forehead" }), undefined);
  });

  test("binds nothing for a performer the scene does not hold", () => {
    assert.equal(prepareTrunkHeadClearance(context, forehead, { type: "site", entity: "absent", site: "forehead" }), undefined);
  });
});
