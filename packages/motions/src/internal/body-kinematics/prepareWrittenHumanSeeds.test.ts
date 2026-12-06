import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWrittenHumanSeeds } from "./prepareWrittenHumanSeeds";

test("writes a prescribed seed only for each goal without a planned seed", async () => {
  const body = await humanFixtureBody("m-average");
  const write = prepareWrittenHumanSeeds(body);
  const goal = { point: { x: 0.3, y: 1, z: 0.3 }, bend: { x: 0.4, y: 1.2, z: 0 } };
  const base: IAutoMovieMotionHumanPosture = { root: { x: 0, y: body.measure.hipHeight, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: { leftLowerArm: [50, 0, 0] }, limbs: {} };
  assert.deepEqual(write(base), {});
  assert.deepEqual(write({ ...base, limbs: { leftArm: { ...goal, seed: { swivel: 10, branch: 1 } as never } } }), {});
  const seeds = write({ ...base, limbs: { leftArm: goal, rightArm: { ...goal, seed: { swivel: 10, branch: 1 } as never } } });
  assert.deepEqual(Object.keys(seeds), ["leftArm"]);
  assert.equal(seeds.leftArm!.prescribed, true);
  assert.equal(seeds.leftArm!.tolerance, AutoMovieEngineHingedArmSwivel.RESOLUTION);
});
