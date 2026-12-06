import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planPhysicalTargetInterval } from "./planPhysicalTargetInterval";

function at(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const INPUT: IAutoMoviePhysicalTargetInterval.IPlanInput = {
  step: 3,
  revision: 0,
  time: 1.25,
  rate: 2,
  nativeRate: 8,
  initial: { a: at(-1) },
  targets: { a: at(9) },
};

describe("planPhysicalTargetInterval", () => {
  test("starts a first interval at (step − 1)/rate from the initial pose", () => {
    const plan = planPhysicalTargetInterval(INPUT);
    assert.equal(plan.start, 1);
    assert.deepEqual(plan.from, { a: at(-1) });
    assert.deepEqual(plan.targets, { a: at(9) });
  });

  test("continues from the previous interval's targets", () => {
    const previous: IAutoMoviePhysicalTargetInterval.IPlan = {
      step: 2,
      revision: 0,
      start: 0.5,
      from: { a: at(0) },
      targets: { a: at(4) },
    };
    const plan = planPhysicalTargetInterval({ ...INPUT, previous });
    assert.equal(plan.start, 1);
    assert.deepEqual(plan.from, { a: at(4) });
  });

  test("retains the completed prefix of a revised interval", () => {
    const previous: IAutoMoviePhysicalTargetInterval.IPlan = {
      step: 3,
      revision: 0,
      start: 1,
      from: { a: at(0) },
      targets: { a: at(4) },
    };
    const plan = planPhysicalTargetInterval({ ...INPUT, revision: 1, previous });
    // Restart at the native tick before 1.25 s: (10 − 1)/8 = 1.125 s, a quarter
    // of the previous 1 s → 1.5 s interval, where the goal had reached x = 1.
    assert.equal(plan.start, 1.125);
    assert.equal(plan.revision, 1);
    assert.deepEqual(plan.from.a!.position, { x: 1, y: 0, z: 0 });
  });
});
