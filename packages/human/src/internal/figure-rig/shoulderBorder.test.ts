import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { HUMAN_JOINT_FOLLOWS } from "../humanoid-rom/HUMAN_JOINT_FOLLOWS";
import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import { ROW_MISS } from "./ROW_MISS";
import { armBall } from "./armBall";
import { girdleLaw } from "./girdleLaw";
import { mirrorShoulderBorder } from "./mirrorShoulderBorder";
import { shoulderBorder } from "./shoulderBorder";

/** Read the border angle interpolated at an azimuth in degrees. */
function borderAt(border: IAutoMovieRigJointBall.IBorder, azimuth: number): number {
  const rows = border.rows;
  const wrap: number = ((azimuth % 360) + 360) % 360;
  for (let i: number = 0; i < rows.length; ++i) {
    const a = rows[i]!;
    const b = rows[(i + 1) % rows.length]!;
    const end: number = i + 1 === rows.length ? 360 : b.at;
    if (wrap >= a.at && wrap <= end) {
      const share: number = end === a.at ? 0 : (wrap - a.at) / (end - a.at);
      return a.most + share * (b.most - a.most);
    }
  }
  return rows[0]!.most;
}

test("Isolate shoulder border preparation and report failed angle brackets", () => {
  const follow = HUMAN_JOINT_FOLLOWS.find(({ of }) => of === "leftUpperArm")!;
  const active = girdleLaw(follow, "left", HUMAN_JOINT_LIMITS.leftShoulder!);
  const arrays = vi.spyOn(Float64Array, "from");
  const measured = (() => {
    try {
      const plain = shoulderBorder("left", null);
      const raised = shoulderBorder("left", active);
      assert.notDeepEqual(plain, raised);
      const counts = [16, 32].map((n) => {
        for (let i = 0; i < n; ++i) {
          const changed = i % 3 === 1;
          const value = shoulderBorder("left", changed ? active : null);
          assert.deepEqual(value, changed ? raised : plain);
          assert.notEqual(value.rows, (changed ? raised : plain).rows);
        }
        // The sampled clearance scan packed at least one xyz triple per degree.
        return arrays.mock.results.filter((r) => r.type === "return" && r.value.length >= 360 * 3).length;
      });
      return { plain, counts };
    } finally {
      arrays.mockRestore();
    }
  })();
  // The follower moves the seed to the antipode of the interior mean,
  // then releases it. The first two looks lie outside on the same side.
  const mean = AutoMovieGeometryQuaternion.rotateVector(armBall("left").rotation, measured.plain.pole);
  const direction = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(mean, { x: 0, y: 0, z: 1 }));
  const reversed = {
    ...active,
    axes: [{ ...active.axes[0]!, direction }, ...active.axes.slice(1)],
    coupling: {
      ...active.coupling,
      from: measured.plain.pole,
      rows: [{ angle: 0, follower: 180 }, { angle: 5, follower: 0 }, { angle: 180, follower: 0 }],
    },
  };
  assert.throws(() => shoulderBorder("left", reversed), (error: unknown) => {
    assert.ok(error instanceof RangeError);
    assert.match(error.message, /left.*bracket/u);
    assert.ok(error.cause && typeof error.cause === "object" && "success" in error.cause && !error.cause.success);
    return true;
  }, JSON.stringify(measured.counts));
  assert.deepEqual(shoulderBorder("left", null), measured.plain);
  assert.deepEqual(measured.counts, [0, 0]);
});

test("mirroring the left shoulder border matches the right shoulder border with and without a girdle", (): void => {
  const leftFollow = HUMAN_JOINT_FOLLOWS.find(({ of }) => of === "leftUpperArm")!;
  const rightFollow = HUMAN_JOINT_FOLLOWS.find(({ of }) => of === "rightUpperArm")!;
  const pairs = [
    [null, null],
    [
      girdleLaw(leftFollow, "left", HUMAN_JOINT_LIMITS.leftShoulder!),
      girdleLaw(rightFollow, "right", HUMAN_JOINT_LIMITS.rightShoulder!),
    ],
  ] as const;

  for (const [leftGirdle, rightGirdle] of pairs) {
    const mirrored: IAutoMovieRigJointBall.IBorder = mirrorShoulderBorder(
      shoulderBorder("left", leftGirdle),
    );
    const direct: IAutoMovieRigJointBall.IBorder = shoulderBorder("right", rightGirdle);
    assert.ok(AutoMovieGeometryVector3.distance(mirrored.pole, direct.pole) < 1e-6);
    assert.ok(AutoMovieGeometryVector3.distance(mirrored.from, direct.from) < 1e-6);
    for (let azimuth: number = 0; azimuth < 360; azimuth += 5) {
      const diff: number = Math.abs(borderAt(mirrored, azimuth) - borderAt(direct, azimuth));
      assert.ok(diff <= ROW_MISS, `azimuth ${azimuth}: diff ${diff}`);
    }
  }
});
