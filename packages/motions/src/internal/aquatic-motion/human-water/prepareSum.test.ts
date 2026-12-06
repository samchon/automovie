import { AutoMovieEngineGravity, AutoMovieEngineMotionHydrodynamics } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSum } from "./prepareSum";

/** The standing fixture's body and its resolved entry bones. */
async function standing(): Promise<{ body: IAutoMovieMotionHumanBody; bones: IAutoMovieResolvedBones }> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
  return { body, bones };
}

describe("prepareSum", () => {
  test("reports the whole body's volume as the sum of its segments' collider volumes", async () => {
    const { body, bones } = await standing();
    const expected: number = body.profile.segments
      .map((segment) => AutoMovieEngineMotionHydrodynamics.volume(segment))
      .filter((volume: number) => volume > 0)
      .reduce((a: number, b: number) => a + b, 0);
    const sum = prepareSum(body, { surface: 0 })(bones, { x: 0, y: 0, z: 0 });
    assert.ok(expected > 0);
    assert.ok(nclose(sum.volume, expected, 1e-12));
  });

  test("lifts a fully submerged body by the weight of the water it displaces, straight up", async () => {
    const { body, bones } = await standing();
    const density: number = 1025;
    const sum = prepareSum(body, { surface: 50, density })(bones, { x: 0, y: 0, z: 0 });
    assert.ok(nclose(sum.submerged, sum.volume, 1e-9 * sum.volume));
    const archimedes: number = density * AutoMovieEngineGravity.STANDARD * sum.volume;
    assert.ok(nclose(sum.buoyancy.y, archimedes, 1e-9 * archimedes));
    assert.equal(sum.buoyancy.x, 0);
    assert.equal(sum.buoyancy.z, 0);
    // Still water on a still body: no drag.
    assert.ok(nclose(sum.drag.x, 0, 1e-12) && nclose(sum.drag.y, 0, 1e-12) && nclose(sum.drag.z, 0, 1e-12));
  });

  test("exerts nothing on a body wholly above the surface, however it moves", async () => {
    const { body, bones } = await standing();
    const sum = prepareSum(body, { surface: -50, fins: 0.1 })(bones, { x: 1, y: -2, z: 3 });
    assert.equal(sum.submerged, 0);
    assert.equal(sum.buoyancy.y, 0);
    assert.ok(nclose(sum.drag.x, 0, 1e-12) && nclose(sum.drag.y, 0, 1e-12) && nclose(sum.drag.z, 0, 1e-12));
  });

  test("drags a submerged moving body against its motion, quadratically in its speed", async () => {
    const { body, bones } = await standing();
    const read = prepareSum(body, { surface: 50 });
    const slow = read(bones, { x: 0, y: 0, z: 0.5 });
    const fast = read(bones, { x: 0, y: 0, z: 1 });
    assert.ok(slow.drag.z < 0);
    assert.ok(nclose(fast.drag.z, 4 * slow.drag.z, 1e-9 * Math.abs(fast.drag.z)));
    // Buoyancy does not depend on the motion.
    assert.equal(fast.buoyancy.y, slow.buoyancy.y);
  });
});
