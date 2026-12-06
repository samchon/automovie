import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPrimitive } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFloorEntryDescent } from "./prepareFloorEntryDescent";

describe("prepareFloorEntryDescent", () => {
  const base: IAutoMovieMotionHumanPosture = { root: { x: 0, y: 0.9, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };
  const entered: IAutoMovieMotionHumanPosture = { ...base, root: { x: 0, y: 0.5, z: 0 }, joints: { spine: [20, 0, 0] } };
  function writer() {
    const calls: { t: number; projection: unknown }[] = [];
    const write: IAutoMovieMotionHumanPrimitive["write"] = (over, t, _before, projection) => {
      calls.push({ t, projection });
      return { ...over, pitch: t };
    };
    return { calls, write };
  }

  test("returns the law's own writer when the body enters standing", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { calls, write } = writer();
    assert.equal(prepareFloorEntryDescent(body, null, 1, () => 0, write, base), write);
    assert.equal(calls.length, 0);
  });

  test("writes the arrival once, at the blend's end and in the body's projection, while preparing", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { calls, write } = writer();
    prepareFloorEntryDescent(body, entered, 1.25, () => 0, write, base);
    assert.deepEqual(calls, [{ t: 1.25, projection: body.projection }]);
  });

  test("blends without the law's writer until the weight is whole, then hands every second to it", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { calls, write } = writer();
    const descent = prepareFloorEntryDescent(body, entered, 1, (t: number) => Math.min(1, t), write, base);
    calls.length = 0;
    descent(base, 0.5);
    assert.equal(calls.length, 0);
    assert.equal(descent(base, 1.5).pitch, 1.5);
    assert.deepEqual(calls, [{ t: 1.5, projection: undefined }]);
  });
});
