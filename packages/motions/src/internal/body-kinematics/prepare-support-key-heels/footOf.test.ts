import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { footOf } from "./footOf";

describe("footOf", async () => {
  const body = await humanFixtureBody("m-average");
  const { sockets } = body.surfaces;

  test("reads the left foot's heel, ball and toe sockets and its bones", () => {
    const foot = footOf(body, "left");
    assert.ok(foot !== undefined);
    assert.equal(foot.side, "left");
    assert.equal(foot.frame, sockets.heelLeft);
    assert.equal(foot.ball, sockets.ballLeft);
    assert.equal(foot.toe, sockets.toeLeft);
    assert.deepEqual(foot.bones, [sockets.heelLeft.bone, "leftToes"]);
    assert.equal(foot.heelIndex, AutoMovieEngineBoneIndex[sockets.heelLeft.bone]);
    assert.equal(foot.toesIndex, AutoMovieEngineBoneIndex.leftToes);
  });

  test("reads the right foot from the right sockets", () => {
    const foot = footOf(body, "right");
    assert.ok(foot !== undefined);
    assert.equal(foot.frame, sockets.heelRight);
    assert.equal(foot.ball, sockets.ballRight);
    assert.equal(foot.toe, sockets.toeRight);
    assert.deepEqual(foot.bones, [sockets.heelRight.bone, "rightToes"]);
    assert.equal(foot.toesIndex, AutoMovieEngineBoneIndex.rightToes);
  });

  test("has no foot where the body has no heel socket", () => {
    const heelless = {
      ...body,
      surfaces: {
        ...body.surfaces,
        sockets: { ...sockets, heelLeft: undefined } as unknown as typeof sockets,
      },
    };
    assert.equal(footOf(heelless, "left"), undefined);
  });
});
