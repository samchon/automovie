import type { IAutoMovieRig, IAutoMovieStagingValue } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { shareReach } from "../test/shareReach";
import { stateBodies } from "../test/stateBodies";
import { solvePose } from "./solvePose";

test("two folded arms that begin at stated postures bring their far tips together", (): void => {
  // A turn about the vertical, then two bars of 0.45 m that rise and bend in one plane.
  const arm = (id: string): IAutoMovieRig => drawChain(id, [
    { length: 0, direction: { x: 0, y: 1, z: 0 } },
    { length: 0.45, freedom: { range: { least: -10, most: 150 }, rest: 50 } },
    { length: 0.45, freedom: { range: { least: 5, most: 160 }, rest: 80 } },
  ]);
  const values: readonly IAutoMovieStagingValue[] = [
    { of: "joint-1", value: 20 }, { of: "joint-2", value: 35 }, { of: "joint-3", value: 110 },
  ];
  const stated: stateBodies.IStated = stateBodies({
    bodies: [
      { rig: arm("giver"), fixed: true, values },
      { rig: arm("taker"), fixed: true, values, place: { position: { x: 0, y: 0, z: 1.7 }, rotation: { x: 0, y: 1, z: 0, w: 0 } } },
    ],
    statements: [{
      type: "relation", id: "clasps", meet: "frames", during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: { type: "body", body: "giver", frame: "tip" }, b: { type: "body", body: "taker", frame: "tip" },
      hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    }],
  });
  // The tips begin 0.81 m apart, and both arms together reach 0.1 m beyond the clasp.
  const { answers, rounds, stopped, pose } = acceptStaged(solvePose(askPose(stated, { rounds: 20 })));
  assert.deepEqual(
    answers.map(({ outcome }) => outcome.type), ["met", "met", "met"],
    `${stopped} after ${rounds} rounds at ${pose.bodies.map((one) => one.values.join(" ")).join(" and ")}`,
  );
  assert.equal(stopped, "settled", `after ${rounds} rounds`);
  // Both arms are alike, so each brings its tip half the way, and a turn to the side would only add to the departure.
  const nearest = shareReach(0.45, 0.85, 35, 110);
  for (const { values } of pose.bodies)
    for (const [index, wanted] of [0, nearest.lift, nearest.bend].entries())
      assert.ok(Math.abs(values[index]! - wanted) <= 0.1, `joint-${index + 1} is at ${values[index]} for ${wanted} degrees`);
});
