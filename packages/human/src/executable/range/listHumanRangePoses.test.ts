import type { IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanClinicalRig } from "../../internal/test/skin-rig/createHumanClinicalRig";
import { listHumanRangePoses } from "./listHumanRangePoses";

const RIG: IAutoMovieSkinRig = createHumanClinicalRig({
  spine: { flexion: [-20, 40], abduction: [5, 15] },
  rightLowerLeg: { flexion: [0, 140] },
});

describe("listHumanRangePoses", () => {
  test("takes each axis to both ends and each joint to its corners", () => {
    const poses = listHumanRangePoses(RIG, ["hips", "spine", "chest", "rightLowerLeg"], 0);
    assert.deepEqual(poses.map(({ name, values }) => [name, ...values.map(({ value }) => value)]), [
      ["spine.flexion.least", -20, 5],
      ["spine.flexion.most", 40, 5],
      ["spine.abduction.least", 0, 5],
      ["spine.abduction.most", 0, 15],
      ["spine.corner0", -20, 5],
      ["spine.corner1", 40, 5],
      ["spine.corner2", -20, 15],
      ["spine.corner3", 40, 15],
      ["rightLowerLeg.flexion.least", 0],
      ["rightLowerLeg.flexion.most", 140],
    ]);
  });

  test("mixes all joints within their ranges, the same way each time", () => {
    const mixed = (): ReturnType<typeof listHumanRangePoses> =>
      listHumanRangePoses(RIG, ["spine", "rightLowerLeg"], 60).filter(({ name }) => name.startsWith("mixture"));
    const poses = mixed();
    assert.equal(poses.length, 60);
    assert.deepEqual(poses, mixed());
    const knees: number[] = poses.map(({ values }) =>
      values.find(({ coordinate }) => coordinate.of === "rightLowerLeg")!.value);
    assert.ok(knees.every((angle) => angle >= 0 && angle <= 140));
    assert.ok(knees.includes(0) && knees.includes(140));
    assert.ok(knees.some((angle) => angle > 0 && angle < 140));
  });
});
