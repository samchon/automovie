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
import { stateProblem } from "./stateProblem";
import { turnNearer } from "./turnNearer";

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

test("prepared 3-axis mirrors read joint definitions once instead of per turnNearer call", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 } as const;
  const stated = stateBodies({
    bodies: [{ rig: supportRig(), fixed: true, place: { position: { x: 0, y: 1, z: 0 }, rotation: still } }],
    statements: [wishFrame({ id: "level", rank: 100, of: onBody("pair", "leftFoot"), hold: { turnX: 10, turnY: 0, turnZ: 0 } })],
  });
  const asked = askPose(stated);
  const problem = stateProblem(asked);
  const body = problem.bodies[0]!;
  let jointReads: number = 0;
  const watchedRig = {
    ...body.rig,
    rig: {
      ...body.rig.rig,
      get joints() {
        ++jointReads;
        return body.rig.rig.joints;
      },
    },
  };
  const watched = { ...problem, bodies: [{ ...body, rig: watchedRig }] };
  const ankle: readonly number[] = ["x", "z", "y"].map((axis) =>
    body.rig.coordinates.findIndex((one) => one.of === "leftFoot" && one.axis === axis),
  );
  const flipped: IAutoMovieResolvedPose = {
    bodies: asked.near.bodies.map((one) => ({
      ...one,
      values: one.values.map((value, index) => (ankle.includes(index) ? 180 : value)),
    })),
  };
  for (let repeat: number = 0; repeat < 6; ++repeat) {
    const nearer = turnNearer(watched, flipped);
    for (const index of ankle)
      assert.equal(nearer.bodies[0]!.values[index], 0);
  }
  assert.equal(jointReads, 0, "prepared mirrors avoid re-reading joint axes per call");
  // Positive control: without prepared mirrors, fallback reads joint definitions on each call.
  const unprepared = { ...watched, bodies: [{ ...body, rig: watchedRig, mirrors: undefined }] };
  turnNearer(unprepared, flipped);
  assert.ok(jointReads > 0, "unprepared path reads joint axes");
});
