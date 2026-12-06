import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { STAGGER_STEP_TIME } from "../../balance/stagger-bounds/STAGGER_STEP_TIME";
import { preparePerturbStepTime } from "./preparePerturbStepTime";

function push(degrees: number): IAutoMovieVector3 {
  return {
    x: 3 * Math.sin((degrees * Math.PI) / 180),
    y: -1,
    z: 3 * Math.cos((degrees * Math.PI) / 180),
  };
}

test("classifies the push by its bearing to the facing, in 90-degree sectors", () => {
  for (const yaw of [0, 90, -135]) {
    const read = preparePerturbStepTime(yaw);
    for (const [relative, step] of [
      [0, "forward"],
      [44, "forward"],
      [46, "side"],
      [90, "side"],
      [-90, "side"],
      [134, "side"],
      [136, "backward"],
      [180, "backward"],
      [-170, "backward"],
    ] as const)
      assert.equal(read(push(yaw + relative)), STAGGER_STEP_TIME[step], `${yaw} ${relative}`);
  }
});

test("takes a purely vertical push as a forward step", () => {
  assert.equal(
    preparePerturbStepTime(30)({ x: 0, y: -5, z: 0 }),
    STAGGER_STEP_TIME.forward,
  );
});

test("does not depend on the push's magnitude", () => {
  const read = preparePerturbStepTime(10);
  const unit: IAutoMovieVector3 = push(100);
  assert.equal(
    read({ x: unit.x * 40, y: 0, z: unit.z * 40 }),
    read({ x: unit.x / 40, y: 0, z: unit.z / 40 }),
  );
});
