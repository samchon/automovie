import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanLegReader } from "./prepareHumanLegReader";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const TURN_90: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
  x: 0,
  y: 1,
  z: 0,
})(90);

describe("prepareHumanLegReader", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("uses fixed-heading knee bend on exact rotation match, updates bend on turned foot, and gates contact on mayPlant", () => {
    const posture = { root: { x: 0, y: 0.9, z: 0 }, yaw: 0 };
    const ankle: IAutoMovieVector3 = { x: 0.1, y: 0.08, z: 0 };

    const plantable = prepareHumanLegReader(body, "left", IDENTITY, true);
    const matched = plantable(posture, ankle, { ...IDENTITY }, true);
    assert.equal(matched.planted, true);
    assert.ok(matched.contact !== undefined);
    matched.contact.x = 99;
    assert.ok(Math.abs(plantable(posture, ankle, IDENTITY, true).contact!.x) < 1);

    const turned = plantable(posture, ankle, TURN_90, false);
    assert.equal(turned.planted, undefined);
    assert.equal(turned.contact, undefined);
    assert.ok(turned.bend.x > matched.bend.x + 0.5);

    const unplantable = prepareHumanLegReader(body, "left", IDENTITY, false);
    const goal = unplantable(posture, ankle, IDENTITY, true);
    assert.equal(goal.planted, undefined);
    assert.equal(goal.contact, undefined);
    assert.ok(vclose(goal.bend, matched.bend, 1e-12));
  });
});
