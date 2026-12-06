import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { worldPlant } from "./worldPlant";

const point = { x: 0.1, y: 0, z: 0.2 };
const bend = { x: 0, y: 0, z: 1 };

test("reads the point of a plant anchored in the world", () => {
  assert.equal(worldPlant({ point, bend, planted: true }), point);
});

test("reads nothing for a free foot, an unplanted goal, a plant riding a bone or no goal", () => {
  const cases: (IAutoMovieHumanLimbGoal | undefined)[] = [
    { point, bend },
    { point, bend, planted: false },
    { point, bend, planted: true, on: "hips" },
    undefined,
  ];
  for (const goal of cases) assert.equal(worldPlant(goal), undefined);
});
