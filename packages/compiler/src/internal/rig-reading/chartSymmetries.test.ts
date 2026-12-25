import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieModelProducts, IAutoMovieRigJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IOpenRig } from "./IOpenRig";
import { chartSymmetries } from "./chartSymmetries";

const jointMotion = AutoMovieGeometryRigReadingOperations.resolveJointMotion;

const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** Axes of a joint that bends about X, swings about ±Z and turns about Y, from the child to the parent. */
const axesOf = (reach: number, middle: 1 | -1): readonly IAutoMovieModelProducts.IAxis[] => [
  { channel: "flexion", unit: "deg", direction: { x: 1, y: 0, z: 0 }, range: [-40, 40] },
  { channel: "abduction", unit: "deg", direction: { x: 0, y: 0, z: middle }, range: [-reach, reach] },
  { channel: "twist", unit: "deg", direction: { x: 0, y: 1, z: 0 }, range: [-20, 20] },
] as readonly IAutoMovieModelProducts.IAxis[];

const read = (reach: number, middle: 1 | -1) => {
  const axes = axesOf(reach, middle);
  const joint = (id: string): IAutoMovieRigJoint => ({ id, parent: "root", child: id, frame: still, motion: jointMotion(axes) });
  const rig: IOpenRig = {
    type: "rig", id: "crab", ends: [],
    links: ["root", "leftArm", "rightArm"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [joint("leftArm"), joint("rightArm")],
    sites: ["left", "right"].map((side) => ({
      id: `${side}Arm#contact`, on: { type: "link", id: `${side}Arm`, frame: still }, surface: { type: "point" },
    })),
    symmetries: [{
      id: "mirror", map: { type: "mirror", point: still.position, normal: { x: 1, y: 0, z: 0 } },
      parts: [{ from: "leftArm", to: "rightArm" }, { from: "rightArm", to: "leftArm" }],
      values: ["abduction", "twist"].map((axis) => ({ coordinate: { of: "leftArm", axis }, factor: -1, offset: 5 })),
    }],
  };
  const joints = ["leftArm", "rightArm"].map((id) => ({ id, axes })) as unknown as IAutoMovieModelProducts["joints"];
  return { motion: rig.joints![0]!.motion.type, symmetry: chartSymmetries({ joints }, rig).symmetries![0]! };
};

describe("The symmetries that a declaration states", (): void => {
  test("keep the names of the axes that keep them", (): void => {
    const { motion, symmetry } = read(60, 1);
    assert.equal(motion, "axes");
    assert.deepEqual(symmetry.values.map(({ coordinate, offset }) => [coordinate.axis, offset]), [["abduction", 5], ["twist", 5]]);
  });

  test("name the coordinates of a ball, whose swing may count the other way", (): void => {
    // Y × X points along −Z, so a middle axis along −Z counts as `y` does.
    for (const [middle, offset] of [[-1, 5], [1, -5]] as const) {
      const { motion, symmetry } = read(120, middle);
      assert.equal(motion, "ball");
      assert.deepEqual(symmetry.values.map((value) => [value.coordinate.axis, value.factor, value.offset]), [["y", -1, offset], ["twist", -1, 5]]);
    }
  });

  test("exchange what was named after a part together with it", (): void => {
    assert.deepEqual(read(60, 1).symmetry.parts.slice(2), [
      { from: "leftArm#contact", to: "rightArm#contact" }, { from: "rightArm#contact", to: "leftArm#contact" },
    ]);
  });
});
