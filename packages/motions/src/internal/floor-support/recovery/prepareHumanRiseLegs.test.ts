import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanRiseFoot } from "./prepareHumanRiseFoot";
import { prepareHumanRiseLegs } from "./prepareHumanRiseLegs";

describe("prepareHumanRiseLegs", () => {
  const heading = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const stance: IAutoMovieMotionHumanRise.Stance = {
    left: { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: heading(0) },
    right: { ankle: { x: -0.1, y: 0.08, z: 0 }, rotation: heading(-10) },
  };

  test("claims each leg over the rise and writes its toes and planted ankle by the raise at that second", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rows: IAutoMovieMotionHumanPrimitive[] = prepareHumanRiseLegs({
      body,
      stance,
      start: 1,
      end: 2,
      // A 20-degree-per-second rise from 1 s.
      degrees: (t: number): number => 20 * (t - 1),
    });
    assert.deepEqual(rows.map(({ channels, start, end }) => [channels.join(), start, end]), [
      ["leftLeg", 1, 2],
      ["rightLeg", 1, 2],
    ]);
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: body.measure.hipHeight, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const right = prepareHumanRiseFoot(body, "right", stance.right);
    // Middle, end, start, then the middle again after those reads.
    for (const [t, degrees] of [[1.5, 10], [2, 20], [1, 0], [1.5, 10]] as const) {
      const written: IAutoMovieMotionHumanPosture = rows[1]!.write(posture, t);
      const point: IAutoMovieVector3 = degrees === 0 ? stance.right.ankle : right(degrees).ankle;
      assert.ok(Math.abs(written.joints.rightToes![0] - degrees) <= 1e-9, `${t}`);
      assert.equal(written.limbs.rightLeg!.planted, true);
      assert.ok(AutoMovieEngineVector3.distance(written.limbs.rightLeg!.point, point) <= 1e-9, `${t}`);
      assert.equal(written.joints.leftToes, undefined);
    }
  });
});
