import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { supportRig } from "../test/support/supportRig";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { solvePose } from "./solvePose";

test("a stretched leg bends its stated knee for a foot that is held nearer", (): void => {
  let before: number = 0;
  // The tolerance is 1 mm. The knee opens with the root of the way, so it may not wait until that is used up.
  for (const lowered of [0, 0.0003, 0.0006, 0.0009, 0.0025, 0.01, 0.04, 0.14]) {
    const stated: stateBodies.IStated = stateBodies({
      // The hip stands 0.11 m beside the ankle, `lowered` below where the straight leg of 0.875 m reaches it.
      bodies: [{
        rig: supportRig(), fixed: true,
        place: { position: { x: -0.11, y: Math.sqrt(0.875 * 0.875 - 0.11 * 0.11) + 0.125 - lowered, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
      statements: [wishFrame({
        id: "foot", rank: 1, of: onBody("pair", "leftFoot"),
        hold: { x: 0.125, y: 0.125, z: 0, turnX: 0, turnY: 0, turnZ: 0 },
      })],
      tolerance: { angle: 1 },
    });
    // Every turn of the leg is stated to be 0.
    const asked = askPose(
      { ...stated, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2, 3, 4, 5, 6) }] },
      { rounds: 20 },
    );
    const solved = acceptStaged(solvePose({ ...asked, habits: new Int32Array(), guess: null }));
    const values: Float64Array = solved.pose.bodies[0]!.values;
    assert.ok(
      solved.answers.every(({ outcome }) => outcome.type === "met"),
      `${lowered}: ${solved.stopped} after ${solved.rounds}, ${values.slice(0, 7).join(" ")}`,
    );
    const strays: number = solved.answers.reduce((most: number, { outcome }): number =>
      (outcome.type === "met" && outcome.remains.unit === "m" ? Math.max(most, outcome.remains.value) : most), 0);
    assert.ok(strays <= 0.0001, `${lowered} leaves the foot ${strays} m beside its place, with the knee at ${values[3]}`);
    // The less way is left between hip and ankle, the more the knee between them has to bend.
    assert.ok(values[3]! >= before, `${lowered} bends the knee by ${values[3]} after ${before}`);
    before = values[3]!;
  }
  assert.ok(before > 45, `the knee bends by ${before}`);
});

test("a stretched leg that leans a little bends its knee for a foot that is held nearer and to its side", (): void => {
  const [aside, down]: readonly [number, number] = [0.0883, 0.8368];
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{
      rig: supportRig(), fixed: true,
      place: { position: { x: -aside, y: down + 0.125, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      values: [{ of: "leftThigh", axis: "z", value: 0.491 }, { of: "leftFoot", axis: "z", value: -0.501 }],
    }],
    statements: [wishFrame({
      id: "foot", rank: 1, of: onBody("pair", "leftFoot"),
      hold: { x: 0.125, y: 0.125, z: 0, turnX: 0, turnY: 0, turnZ: 0 },
    })],
    tolerance: { angle: 1 },
  });
  const asked = askPose(
    { ...stated, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2, 3, 4, 5, 6) }] },
    { rounds: 20 },
  );
  const solved = acceptStaged(solvePose(asked));
  const values: Float64Array = solved.pose.bodies[0]!.values;
  assert.ok(
    solved.answers.every(({ outcome }) => outcome.type === "met"),
    `${solved.stopped} after ${solved.rounds}, ${values.slice(0, 7).join(" ")}`,
  );
  // Two bars of 0.375 and 0.5 m whose ends are that far apart, by the law of cosines.
  const bend: number = (AutoMovieGeometryMath.acos((aside * aside + down * down - 0.375 * 0.375 - 0.25) / 0.375) * 180) / Math.PI;
  assert.ok(Math.abs(values[3]! - bend) <= 1, `the knee bends by ${values[3]} for ${bend}`);
});
