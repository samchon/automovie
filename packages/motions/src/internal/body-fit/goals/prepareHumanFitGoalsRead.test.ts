import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFitGoals, IAutoMovieResolvedBone } from "@automovie/interface";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitGoalsRead } from "./prepareHumanFitGoalsRead";

describe("prepareHumanFitGoalsRead", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones: IAutoMovieResolvedBone[] = [];
  body.massModel.segments.forEach((s, i: number): void => {
    bones[AutoMovieEngineBoneIndex[s.bone]] = {
      bone: s.bone,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0.01 * i, y: 0.04 * i, z: 0 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  });
  const [a, b, c] = body.massModel.segments;
  const angle: IAutoMovieMotionHumanFitGoals.IAngle = {
    points: [[{ bone: a!.bone }], [{ bone: b!.bone, point: { x: 0, y: 0, z: 0.1 } }], [{ bone: c!.bone }]],
    degrees: { type: "exact", value: 170 },
  };

  test("reads the angles in goal order and no centre unless asked", () => {
    const reading = prepareHumanFitGoalsRead(body, [angle, angle])(bones);
    assert.equal(reading.angles.length, 2);
    assert.equal(reading.angles[0], reading.angles[1]);
    assert.equal(reading.centre, undefined);
  });

  test("reads the body's centre of mass when a centre goal asks", () => {
    const reading = prepareHumanFitGoalsRead(body, [], { point: { x: 0, y: 1, z: 0 } })(bones);
    assert.deepEqual(reading.angles, []);
    assert.deepEqual(reading.centre, AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(body.massModel)(bones));
  });
});
