import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import { liftBuiltRouteFloorPoint } from "./liftBuiltRouteFloorPoint";

void test("keeps the plan position and reads the floor's ground height", (): void => {
  const floor = { ground: (x: number, z: number): number => x + 10 * z } as unknown as IBuiltRouteFloor;
  assert.deepEqual(liftBuiltRouteFloorPoint(floor, { x: 1, y: 99, z: 2 }), { x: 1, y: 21, z: 2 });
});
