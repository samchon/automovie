import type { IAutoMovieResolvedRig, IAutoMovieRigJointBall } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRigOfJoint } from "../test/createRigOfJoint";
import type { IRigRoom } from "./IRigRoom";
import { roomOf } from "./roomOf";

const near = (actual: number, expected: number, tolerance: number = 1e-6): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

/** Compare every slope with the change of the value over a small step to both sides. */
function checkSlopes(rig: IAutoMovieResolvedRig, coordinate: number, values: readonly number[]): void {
  const STEP: number = 1e-3;
  for (const { coordinate: other, least, most } of roomOf(rig, coordinate, values).slopes) {
    const [below, above] = [-STEP, STEP].map((change): IRigRoom => roomOf(rig, coordinate, values.map((value, index) => (index === other ? value + change : value))));
    near(least, (above!.least - below!.least) / (2 * STEP));
    near(most, (above!.most - below!.most) / (2 * STEP));
  }
}

describe("The room of a coordinate", (): void => {
  /** A lid whose slide opens further the more its hinge is turned. */
  const lid: IAutoMovieResolvedRig = createRigOfJoint({ type: "axes", axes: [] }, [
    { least: -30, most: 90 },
    { motion: "slide", unit: "m", least: -0.5, most: 0.4, by: { coordinate: 0, rows: Float64Array.of(0, -0.1, 0.1, 40, -0.3, 0.3, 80, -0.3, 0.7) } },
  ]);

  test("a range over another coordinate is linear between its rows and constant beyond them", (): void => {
    const room = (at: number): IRigRoom => roomOf(lid, 1, [at, 0]);
    for (const [at, least, most] of [[-1e200, -0.1, 0.1], [0, -0.1, 0.1], [10, -0.15, 0.15], [40, -0.3, 0.3], [45, -0.3, 0.35]] as const) {
      near(room(at).least, least);
      near(room(at).most, most);
      assert.deepEqual(room(at).binds, { least: "rangeBy", most: "rangeBy" });
    }
    for (const at of [-20, 10, 45]) checkSlopes(lid, 1, [at, 0]);
  });

  test("the range that encloses all rows binds where a row reaches beyond it, and then no slope is left", (): void => {
    const { least, most, slopes, binds } = roomOf(lid, 1, [70, 0]);
    assert.deepEqual([least, most, binds.most], [-0.3, 0.4, "range"]);
    assert.deepEqual(slopes, [{ coordinate: 0, least: 0, most: 0 }]);
  });

  test("two bounds that pass each other meet, and the room never turns around", (): void => {
    const rig: IAutoMovieResolvedRig = createRigOfJoint({ type: "axes", axes: [] }, [
      {}, { least: 0, most: 5, by: { coordinate: 0, rows: Float64Array.of(0, 7, 9, 10, -4, -2) } },
    ]);
    for (const [at, value] of [[0, 5], [10, 0]] as const) {
      const { least, most } = roomOf(rig, 1, [at, 0]);
      assert.deepEqual([least, most], [value, value]);
    }
  });

  test("a coordinate without a range keeps its infinite bounds and depends on nothing", (): void => {
    const { least, most, slopes } = roomOf(createRigOfJoint({ type: "axes", axes: [] }, [{}]), 0, [1234]);
    assert.deepEqual([least, most, slopes], [-Infinity, Infinity, []]);
  });

  const ball = (samples: readonly (readonly [x: number, y: number])[], range: (x: number, y: number) => { least: number; most: number }): IAutoMovieResolvedRig => {
    const freedom = { range: { least: -170, most: 170 }, rest: 0 };
    const motion: IAutoMovieRigJointBall = {
      type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom,
      twistBySwing: samples.map(([x, y]) => ({ x, y, range: range(x, y) })),
    };
    return createRigOfJoint(motion, (["swing-x", "swing-y", "twist"] as const).map((kind) => ({ motion: kind, least: -170, most: 170 })));
  };

  test("a twist over measured swings gives back a law that is linear, inside of the samples", (): void => {
    const law = (x: number, y: number): { least: number; most: number } => ({ least: -40 + 0.2 * x - 0.1 * y, most: 60 - 0.3 * x + 0.25 * y });
    const rig: IAutoMovieResolvedRig = ball([[-60, -40], [70, -50], [80, 60], [-50, 70], [5, 3]], law);
    for (const [x, y] of [[0, 0], [31, -17], [-20, 40]] as const) {
      const room: IRigRoom = roomOf(rig, 2, [x, y, 0]);
      near(room.least, law(x, y).least);
      near(room.most, law(x, y).most);
      for (const [index, least, most] of [[0, 0.2, -0.3], [1, -0.1, 0.25]] as const) {
        near(room.slopes[index]!.least, least);
        near(room.slopes[index]!.most, most);
      }
    }
  });

  test("over four samples on one circle one diagonal holds everywhere, whatever the rounding is", (): void => {
    // The middle is 40 on the diagonal of the second and third sample, and 10 on the other one.
    for (const [away, wide] of [[0, 60], [0.1, 0.1], [0.1, 0.7], [-33.3, 70.1]] as const) {
      const rig: IAutoMovieResolvedRig = ball(
        [[away, away], [away + wide, away], [away, away + wide], [away + wide, away + wide]],
        (x, y) => ({ least: -60, most: (x === y ? 10 : 40) }),
      );
      for (let column: number = 0; column <= 20; ++column)
        for (let row: number = 0; row <= 20; ++row) {
          const [u, v] = [column / 20, row / 20];
          near(roomOf(rig, 2, [away + wide * u, away + wide * v, 0]).most, 40 - 30 * Math.abs(1 - u - v));
        }
    }
  });

  test("beyond the samples it is that of the nearest place between them, and it goes on without a jump", (): void => {
    const rig: IAutoMovieResolvedRig = ball([[0, 0], [50, 0], [0, 50]], (x, y) => ({ least: -10 - x, most: 20 + y }));
    near(roomOf(rig, 2, [30, -80, 0]).least, -40);
    near(roomOf(rig, 2, [-70, 20, 0]).most, 40);
    const { least, most } = roomOf(rig, 2, [-1e300, 1e300, 0]);
    assert.ok(Number.isFinite(least) && Number.isFinite(most));
    near(roomOf(rig, 2, [90, 90, 0]).most, 45);
    for (const values of [[30, -80, 0], [90, 80, 0], [-20, -20, 0]]) checkSlopes(rig, 2, values);
    near(roomOf(rig, 2, [30, -1e-9, 0]).least, roomOf(rig, 2, [30, 1e-9, 0]).least);
  });
});
