import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanLegGoalAt } from "./prepareHumanLegGoalAt";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareHumanLegGoalAt", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("attaches the MTP sole contact only when planted and directs knee bend along foot heading", () => {
    const goalAt = prepareHumanLegGoalAt(body, "left");
    const posture = { root: { x: 0, y: 0.9, z: 0 }, yaw: 0 };
    const ankle: IAutoMovieVector3 = { x: 0.1, y: 0.08, z: 0.2 };

    const planted = goalAt(posture, ankle, IDENTITY, true);
    assert.ok(vclose(planted.point, ankle, 1e-12));
    assert.equal(planted.planted, true);
    assert.ok(planted.contact !== undefined);
    assert.ok(planted.contact.y < 0 && planted.contact.z > 0);
    assert.ok(planted.bend.z > posture.root.z);

    const airborne = goalAt(posture, ankle, IDENTITY, false);
    assert.equal(airborne.planted, undefined);
    assert.equal(airborne.contact, undefined);

    // Overriding heading to +90 deg swings the knee target toward +X instead of +Z.
    const turned = goalAt(posture, ankle, IDENTITY, false, 90);
    assert.ok(turned.bend.x > planted.bend.x + 0.5);
  });
});
