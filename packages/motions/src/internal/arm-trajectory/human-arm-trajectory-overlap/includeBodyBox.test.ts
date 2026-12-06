import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { emptyHumanArmTrajectoryBox } from "../clearance/emptyHumanArmTrajectoryBox";
import { includeBodyBox } from "./includeBodyBox";

describe("includeBodyBox", () => {
  test("grows the box to the union with another box", () => {
    const into = { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } };
    includeBodyBox(into, { min: { x: -1, y: 0.5, z: 0.5 }, max: { x: 0.5, y: 2, z: 0.75 } });
    assert.deepStrictEqual(into, { min: { x: -1, y: 0, z: 0 }, max: { x: 1, y: 2, z: 1 } });
  });

  test("copies a box into an empty one", () => {
    const into = emptyHumanArmTrajectoryBox();
    const box = { min: { x: 1, y: 2, z: 3 }, max: { x: 4, y: 5, z: 6 } };
    includeBodyBox(into, box);
    assert.deepStrictEqual(into, box);
  });
});
