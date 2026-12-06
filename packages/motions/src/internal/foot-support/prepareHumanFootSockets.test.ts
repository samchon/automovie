import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanFootSockets } from "./prepareHumanFootSockets";

describe("prepareHumanFootSockets", async () => {
  const body = await humanFixtureBody("m-average");
  const bones = preparePoseBones(body)({ skeleton: body.skeleton.id, root: null, joints: [] });

  test("lists the heel, ball and toe in order, each further forward on the resting foot", () => {
    for (const side of ["left", "right"] as const) {
      const sockets = prepareHumanFootSockets(body, side)(bones);
      assert.deepEqual(sockets.map((socket) => socket.socket), ["heel", "ball", "toe"]);
      assert.ok(sockets[0]!.point.z < sockets[1]!.point.z && sockets[1]!.point.z < sockets[2]!.point.z, side);
      assert.ok(side === "left" ? sockets[1]!.point.x > 0 : sockets[1]!.point.x < 0, side);
    }
  });
});
