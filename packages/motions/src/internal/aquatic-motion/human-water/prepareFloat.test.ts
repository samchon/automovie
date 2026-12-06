import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareFloat } from "./prepareFloat";
import { prepareSum } from "./prepareSum";

describe("prepareFloat", () => {
  test("raises the still body to where buoyancy just carries its weight", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
    const weight: number = body.profile.mass * AutoMovieEngineGravity.STANDARD;
    for (const water of [{ surface: 0.9 }, { surface: -1.2, density: 1025 }]) {
      const offset: number | null = prepareFloat(body, water)(bones);
      assert.ok(offset !== null);
      // Raising the body by the offset is lowering the surface by it.
      const lift = (raise: number): number =>
        prepareSum(body, { ...water, surface: water.surface - raise })(bones, { x: 0, y: 0, z: 0 }).buoyancy.y;
      assert.ok(lift(offset - 1e-5) >= weight, `${water.surface}`);
      assert.ok(lift(offset + 1e-5) < weight, `${water.surface}`);
    }
  });

  test("finds no placement in a fluid too thin to carry the body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
    // Air's density: even wholly immersed, the displaced mass is a tiny share of the body's.
    assert.equal(prepareFloat(body, { surface: 0, density: 1.2 })(bones), null);
  });
});
