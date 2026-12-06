import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareFitHumanLegSwivel } from "./prepareFitHumanLegSwivel";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareFitHumanLegSwivel", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("fits a bent leg's branch and swivel deterministically and turns swivel when knee bend moves outward", () => {
    const fit = prepareFitHumanLegSwivel(body, "left");
    const hip: IAutoMovieVector3 = {
      ...body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!,
      y: 0.9,
    };
    const target: IAutoMovieVector3 = { x: hip.x, y: 0.25, z: hip.z + 0.05 };
    const forward = fit(
      IDENTITY,
      hip,
      target,
      { x: hip.x, y: 0.55, z: hip.z + 0.8 },
      IDENTITY,
    );
    const outwardFoot = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(45);
    const outward = fit(
      IDENTITY,
      hip,
      target,
      { x: hip.x + 0.8, y: 0.55, z: hip.z },
      outwardFoot,
    );

    assert.deepEqual(
      fit(IDENTITY, hip, target, { x: hip.x, y: 0.55, z: hip.z + 0.8 }, IDENTITY),
      forward,
    );
    assert.ok(Math.abs(outward.swivel - forward.swivel) > 20);
  });
});
