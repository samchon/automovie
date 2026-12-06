import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { skeletonRestHeight } from "./skeletonRestHeight";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const bone = (name: "hips" | "spine" | "leftUpperLeg", parent: "hips" | null, y: number) => ({
  bone: name,
  parent,
  rest: { translation: { x: 0, y, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
  constraint: null,
});

describe("skeletonRestHeight", (): void => {
  test("spans zero for an empty skeleton", (): void => {
    assert.equal(skeletonRestHeight({ id: "rig", bones: [] }), 0);
  });

  test("spans the lowest to the highest rest joint", (): void => {
    const skeleton: IAutoMovieSkeleton = {
      id: "rig",
      bones: [bone("hips", null, 1), bone("spine", "hips", 0.25), bone("leftUpperLeg", "hips", -0.5)],
    };
    // Joints stand at 1, 1.25 and 0.5.
    assert.ok(Math.abs(skeletonRestHeight(skeleton) - 0.75) <= 1e-15);
  });
});
