import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalTargetIntervalSample } from "./preparePhysicalTargetIntervalSample";

function at(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

describe("preparePhysicalTargetIntervalSample", () => {
  test("interpolates from the plan start to step/rate", () => {
    const plan: IAutoMoviePhysicalTargetInterval.IPlan = {
      step: 3,
      revision: 0,
      start: 1,
      from: { a: at(0), b: at(0) },
      targets: { a: at(4), b: at(8) },
    };
    // Rate 2: the interval spans 1 s to 1.5 s.
    const sample = preparePhysicalTargetIntervalSample(plan, 2, ["a"]);
    const quarter = sample(1.125);
    assert.deepEqual(Object.keys(quarter), ["a"]);
    assert.equal(quarter.a!.pose.position.x, 1);
    assert.equal(quarter.a!.velocity.x, 8);
    assert.equal(sample(2).a!.pose.position.x, 4);
  });
});
