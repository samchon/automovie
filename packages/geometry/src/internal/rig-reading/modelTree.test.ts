import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryRigReadingOperations } from "../../index";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";

const rest = {
  translation: { x: 2, y: 3, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function joint(z: number, reach: number): IAutoMovieModelProducts.IJoint {
  return {
    id: "a", parent: null, kind: "hinge", rest, parts: [],
    axes: [
      { channel: "s", direction: { x: 1, y: 0, z: 0 }, unit: "deg", range: null },
      { channel: "m", direction: { x: 0, y: 0, z }, unit: "deg", range: [-reach, 10] },
      { channel: "t", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: null },
    ],
  };
}

test("the ball range and its offsets count the same way at the threshold", () => {
  for (const z of [-1, 1]) {
    const source = { entity: null, joints: [joint(z, 85)] };
    const tree = AutoMovieGeometryRigReadingOperations.modelTree(source);
    const motion = tree.joints[0]!.motion;
    assert.equal(motion.type, "ball");
    assert.deepEqual(motion.y.range, z > 0 ? { least: -10, most: 85 } : { least: -85, most: 10 });
    const rig: AutoMovieGeometryRigReadingOperations.IOpenRig = {
      type: "rig", id: "pair", ends: [], joints: tree.joints,
      links: ["root", "a", "b", "a#x", "b#x", "a#x#y", "b#x#y"].map(
        (id) => ({ id, solids: [], mass: null }),
      ),
    };
    assert.equal(AutoMovieGeometryRigReadingOperations.chartSymmetries({ get joints(): never { throw Error(); } }, rig), rig);
    const parts = [{ from: "a", to: "b" }, { from: "a#x", to: "b" }];
    const result = AutoMovieGeometryRigReadingOperations.chartSymmetries(source, {
      ...rig,
      symmetries: [{
        id: "reflect", parts,
        map: { type: "mirror", point: rest.translation, normal: { x: 1, y: 0, z: 0 } },
        values: [3, 0].map((offset) => ({ coordinate: { of: "a", axis: "m" }, factor: -1, offset })),
      }],
    });
    const symmetry = result.symmetries![0]!;
    assert.equal(result.ends, rig.ends);
    assert.deepEqual(symmetry.parts, [...parts, { from: "a#x#y", to: "b#x#y" }]);
    assert.deepEqual(symmetry.values.map(({ coordinate, factor, offset }) =>
      [coordinate.axis, factor, offset]), [["y", -1, -3 * z], ["y", -1, 0]]);
    for (const reach of [adjacentFloat64(85, false), 85, adjacentFloat64(85, true)]) {
      const lower = joint(z, reach);
      const upper: IAutoMovieModelProducts.IJoint = {
        ...lower, axes: lower.axes.map((axis, i): IAutoMovieModelProducts.IAxis =>
          i === 1 ? { ...axis, range: [-10, reach] } : axis),
      };
      for (const item of [lower, upper])
        assert.equal(AutoMovieGeometryRigReadingOperations.modelTree({ entity: null, joints: [item] }).joints[0]!.motion.type,
          reach < 85 ? "axes" : "ball");
    }
  }
});

test("a held axis survives coupling and a supplied motion takes precedence", () => {
  const held: IAutoMovieModelProducts.IJoint = {
    ...joint(1, 85), axes: [{ ...joint(1, 85).axes[0]!, range: [0, 0] }],
  };
  const source = { entity: null, joints: [held] };
  const plain = AutoMovieGeometryRigReadingOperations.modelTree(source).joints[0]!.motion;
  assert.deepEqual(plain, { type: "axes", axes: [] });
  const moving = AutoMovieGeometryRigReadingOperations.modelTree(source, new Set(["a"])).joints[0]!.motion;
  assert.equal(moving.type, "axes");
  assert.equal(moving.axes.length, 1);
  const tree = AutoMovieGeometryRigReadingOperations.modelTree({
    entity: null, joints: [held, { ...joint(1, 85), parent: "a", id: "b", motion: plain }],
  });
  assert.equal(tree.joints[1]!.motion, plain);
  assert.deepEqual(tree.frames.get("b")!.position, { x: 4, y: 6, z: 0 });
});
