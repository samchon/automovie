import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalTargetInterval } from "./preparePhysicalTargetInterval";

function at(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

describe("preparePhysicalTargetInterval", () => {
  test("shares one clock between the fraction and the samples", () => {
    const plan: IAutoMoviePhysicalTargetInterval.IPlan = {
      step: 2,
      revision: 1,
      start: 0.5,
      from: { a: at(0) },
      targets: { a: at(2) },
    };
    // Rate 2: the interval spans 0.5 s to 1 s.
    const prepared = preparePhysicalTargetInterval(plan, 2);
    assert.equal(prepared.plan, plan);
    assert.equal(prepared.fraction(0.75), 0.5);
    assert.equal(prepared.sample(0.75).a!.pose.position.x, 1);
    assert.equal(prepared.sample(0.75).a!.velocity.x, 4);
    assert.equal(prepared.fraction(1), 1);
  });
});
