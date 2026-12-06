import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalJointInertia } from "./preparePhysicalJointInertia";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("preparePhysicalJointInertia", () => {
  it("combines both rotated world tensors harmonically per joint axis", () => {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: 0, z: 0 });
    const child = world.createBody(true, { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
    child.setMass(1, { x: 0, y: 0, z: 0 }, { x: 2, y: 3, z: 4 }, IDENTITY);
    const parent = world.createBody(true, { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
    parent.setMass(1, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, IDENTITY);
    // The quarter turn about Z maps the joint X axis onto the child's Y (I = 3)
    // and Y onto its X (I = 2): 1 / (1/3 + 1) = 0.75, 1 / (1/2 + 1) = 2/3 and
    // 1 / (1/4 + 1) = 0.8 against the unit parent.
    const inertia = preparePhysicalJointInertia(child, parent)({
      x: 0,
      y: 0,
      z: Math.SQRT1_2,
      w: Math.SQRT1_2,
    });
    // The native solver stores inertia in single precision.
    for (const [actual, expected] of [
      [inertia.x, 0.75],
      [inertia.y, 2 / 3],
      [inertia.z, 0.8],
    ] as const)
      assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} vs ${expected}`);
  });
});
