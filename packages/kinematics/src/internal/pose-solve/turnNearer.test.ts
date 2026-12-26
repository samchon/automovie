import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { supportRig } from "../test/support/supportRig";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { solvePose } from "./solvePose";

test("an ankle that keeps its attitude at two seconds keeps it on the way between them", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 } as const;
  const stated = stateBodies({
    bodies: [{ rig: supportRig(), fixed: true, place: { position: { x: 0, y: 1, z: 0 }, rotation: still } }],
    statements: [wishFrame({ id: "level", rank: 100, of: onBody("pair", "leftFoot"), hold: { turnX: 10, turnY: 0, turnZ: 0 } })],
  });
  const { rig } = stated.staging.bodies[0]!;
  const ankle: readonly number[] = ["x", "z", "y"].map((axis) =>
    rig.coordinates.findIndex((one) => one.of === "leftFoot" && one.axis === axis),
  );
  const asked = askPose(stated);
  const habits: Int32Array = Int32Array.from(asked.costs.keys());
  // Half turns about square axes: `(180, 180, 180)` is the attitude of `(0, 0, 0)`.
  const [first, second] = [[0, 0, 0], [180, -180, 180]].map((turns): readonly number[] => {
    const guess: IAutoMovieResolvedPose = {
      bodies: asked.near.bodies.map((one) => ({
        ...one, values: one.values.map((value, index) => (ankle.includes(index) ? turns[ankle.indexOf(index)]! : value)),
      })),
    };
    const solved = acceptStaged(solvePose({ ...asked, habits, guess }));
    assert.equal(solved.answers.every(({ outcome }) => outcome.type === "met"), true);
    return ankle.map((index) => solved.pose.bodies[0]!.values[index]!);
  });
  for (const [index, value] of first!.entries())
    assert.ok(Math.abs(value - second![index]!) < 1, `${first!.join(" ")} and ${second!.join(" ")}`);
});
