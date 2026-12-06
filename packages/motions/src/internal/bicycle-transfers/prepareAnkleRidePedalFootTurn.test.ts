import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareAnkleRidePedalFootTurn } from "./prepareAnkleRidePedalFootTurn";

describe("prepareAnkleRidePedalFootTurn", () => {
  test("leaves reachable pedals unturned, solves exact plantarflexion to bent reach while pinning the ball, and reports shortfall beyond ankling", async () => {
    const body = await humanFixtureBody("m-average");
    const length: number = body.measure.thigh + body.measure.shank;
    const knee: number = 30;
    const reach: number = length * Math.cos((knee * Math.PI) / 360);
    const turnFoot = prepareAnkleRidePedalFootTurn(body, "right", knee, 35);
    const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    const hip: IAutoMovieVector3 = { x: -0.1, y: 1.0, z: 0 };
    const contact: IAutoMovieVector3 = { x: 0, y: -0.06, z: 0.14 };

    // 1. Comfortable pedal well inside bent reach -> 0 deg turn, 0 shortfall.
    const easy = turnFoot(
      { point: { x: -0.1, y: 1.0 - 0.65 * reach, z: 0 }, bend: { x: -0.1, y: 0.6, z: 0.3 }, contact },
      hip,
      identity,
    );
    assert.equal(easy.degrees, 0);
    assert.equal(easy.shortfall, 0);

    // 2. Pedal slightly past bent reach so plantarflexion about the ball lifts the ankle to `reach`.
    const borderGoalPoint: IAutoMovieVector3 = { x: -0.1, y: 1.0 - (reach + 0.04), z: 0 };
    const solved = turnFoot(
      { point: borderGoalPoint, bend: { x: -0.1, y: 0.6, z: 0.3 }, contact },
      hip,
      identity,
    );
    assert.ok(Math.abs(solved.degrees) > 0 && Math.abs(solved.degrees) < 35);
    assert.ok(Math.abs(solved.distance - reach) <= 1e-6);
    assert.equal(solved.shortfall, 0);

    const ballBefore: IAutoMovieVector3 = AutoMovieEngineVector3.add(borderGoalPoint, contact);
    const ballAfter: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      solved.placement.point,
      AutoMovieEngineQuaternion.rotateVector(solved.placement.rotation, solved.placement.contact!),
    );
    assert.ok(AutoMovieEngineVector3.distance(ballBefore, ballAfter) <= 1e-9);

    // 3. Pedal far below the leg -> clamps to 35 deg and reports exact positive shortfall.
    const unreachable = turnFoot(
      { point: { x: -0.1, y: 1.0 - (length + 0.4), z: 0 }, bend: { x: -0.1, y: 0.5, z: 0.3 }, contact },
      hip,
      identity,
    );
    assert.equal(Math.abs(unreachable.degrees), 35);
    assert.ok(Math.abs(unreachable.shortfall - (unreachable.distance - length)) <= 1e-12);
    assert.ok(unreachable.shortfall > 0.1);
  });
});
