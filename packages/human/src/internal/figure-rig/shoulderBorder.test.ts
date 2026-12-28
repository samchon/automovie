import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_JOINT_FOLLOWS } from "../humanoid-rom/HUMAN_JOINT_FOLLOWS";
import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import { ROW_MISS } from "./ROW_MISS";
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
    assert.ok(V.distance(mirrored.pole, direct.pole) < 1e-6);
    assert.ok(V.distance(mirrored.from, direct.from) < 1e-6);
    for (let azimuth: number = 0; azimuth < 360; azimuth += 5) {
      const diff: number = Math.abs(borderAt(mirrored, azimuth) - borderAt(direct, azimuth));
      assert.ok(diff <= ROW_MISS, `azimuth ${azimuth}: diff ${diff}`);
    }
  }
});
