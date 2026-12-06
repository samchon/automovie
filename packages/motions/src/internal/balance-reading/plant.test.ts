import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { plant } from "./plant";

test("reads a planted foot's floor point and nothing for a free or carried foot", (): void => {
  const point = { x: 0.1, y: 0, z: -0.2 };
  const goal: IAutoMovieHumanLimbGoal = { point, bend: { x: 0.1, y: 0.5, z: 0.3 } };
  assert.equal(plant({ ...goal, planted: true }), point);
  assert.equal(plant({ ...goal, planted: false }), undefined);
  assert.equal(plant(goal), undefined);
  assert.equal(plant({ ...goal, planted: true, on: "hips" }), undefined);
  assert.equal(plant(undefined), undefined);
});
