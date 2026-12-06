import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ridesSide } from "./ridesSide";

test("rides a side only when the goal sits on one of that side's bones", () => {
  const point = { x: 0, y: 0, z: 0 };
  const bend = { x: 0, y: 0, z: 1 };
  const onLeft: IAutoMovieHumanLimbGoal = { point, bend, on: "leftUpperLeg" };
  const onHead: IAutoMovieHumanLimbGoal = { point, bend, on: "head" };
  const free: IAutoMovieHumanLimbGoal = { point, bend };
  assert.deepEqual([ridesSide(onLeft, "left"), ridesSide(onLeft, "right")], [true, false]);
  assert.deepEqual([ridesSide(onHead, "left"), ridesSide(free, "left")], [false, false]);
});
