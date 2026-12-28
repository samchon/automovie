import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layHomes } from "./layHomes";

const frame: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: 3 },
  rotation: AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0.3, y: 0, z: 0 }),
};
const joint = (id: string, motion: IAutoMovieRigAxis["motion"], ends: readonly [number, number] | null): IAutoMovieRigJoint => ({
  id, parent: "root", child: id, frame,
  motion: {
    type: "axes",
    axes: [{
      id: "travel", motion, direction: { x: 0, y: 1, z: 0 }, rest: 0,
      range: ends === null ? null : { least: ends[0], most: ends[1] },
    }],
  },
});
const axisOf = (one: IAutoMovieRigJoint): IAutoMovieRigAxis => {
  assert.ok(one.motion.type === "axes");
  return one.motion.axes[0]!;
};
/** Where a joint of one axis carries a point of its link. */
const placed = (one: IAutoMovieRigJoint, value: number): readonly number[] => {
  const { motion, direction } = axisOf(one);
  const point = { x: 0.5, y: 0.1, z: 0 };
  const { x, y, z } = AutoMovieGeometryRigidTransform.prepareCompose(one.frame)({
    position: motion === "turn"
      ? AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.fromAxisAngleVector(
            AutoMovieGeometryVector3.scale(direction, value * Math.PI / 180),
          ),
          point,
        )
      : AutoMovieGeometryVector3.add(point, AutoMovieGeometryVector3.scale(direction, value)),
    rotation: AutoMovieGeometryQuaternion.identity(),
  }).position;
  return [x, y, z];
};

describe("The declared zero of a joint", (): void => {
  for (const [motion, home, ends] of [
    ["turn", 30, [-20, 50]],
    ["slide", -0.4, [-0.1, 0.3]],
    ["turn", 200, null],
  ] as const)
    test(`a ${motion} that rests at ${home} counts from it and goes to the same places`, (): void => {
      const counted = joint("lid", motion, ends);
      const [laid] = layHomes([counted], { lid: home });
      const axis = axisOf(laid!);
      assert.equal(axis.rest, home);
      assert.deepEqual(axis.range, ends === null ? null : { least: ends[0] + home, most: ends[1] + home });
      for (const from of [0, ...(ends ?? [-90, 400])]) {
        const before = placed(counted, from);
        const after = placed(laid!, from + home);
        for (const [i, one] of before.entries()) assert.ok(nclose(after[i]!, one, 1e-9), `${after} ${before}`);
      }
    });

  test("a joint without one stays the same object", (): void => {
    const joints = [joint("a", "turn", null), joint("toString", "turn", null)];
    assert.equal(layHomes(joints, undefined), joints);
    const laid = layHomes(joints, { a: 0 });
    assert.deepEqual(laid.map((one, i) => one === joints[i]), [true, true]);
  });
});
