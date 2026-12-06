import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanPostureRawFree } from "./humanPostureRawFree";

const free: IAutoMovieHumanLimbGoal = { point: { x: 0, y: 1, z: 0.3 }, bend: { x: 0, y: 0, z: 1 }, reach: "toward", rotation: { x: 0, y: 0, z: 0, w: 1 } };

test("admits a goal holding only its point, bend, reach and rotation", () => {
  assert.equal(humanPostureRawFree(free), true);
});

test("refuses each constraint that ties the limb to more than its point", () => {
  const extra: Partial<IAutoMovieHumanLimbGoal>[] = [
    { bendPlaced: true }, { elbow: "out" as never }, { planted: false }, { contact: { x: 0, y: 0, z: 0 } },
    { limits: [] }, { on: "hips" }, { reference: {} as never }, { seed: { swivel: 0, branch: 1 } as never },
    { clear: [] }, { clearExternal: [] }, { rests: [] }, { restsOwn: {} as never }, { clearanceOn: {} as never },
  ];
  for (const e of extra) assert.equal(humanPostureRawFree({ ...free, ...e }), false, Object.keys(e)[0]);
});
