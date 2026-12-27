import type { IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listHumanRangePoses } from "../range/listHumanRangePoses";
import { listHumanClinicalJoints } from "./listHumanClinicalJoints";
import { prepareHumanCaptureStance } from "./prepareHumanCaptureStance";

const Z = { x: 0, y: 0, z: 1 };
const FREE = { rest: 0, range: { least: -90, most: 90 } };
const ARM = "leftUpperArm";

/** The carrier turns about the same axis as the first swing of the arm. */
function arms(share: number) {
  let placements = 0;
  let directions = 0;
  const frame = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const bones = [ARM, "rightUpperArm"];
  const skin: Pick<IAutoMovieSkinRig, "rig" | "readings"> = {
    rig: {
      type: "rig", id: "arms",
      links: ["chest", "carrier", ...bones].map((id) => ({ id, solids: [], mass: null })),
      joints: [
        {
          id: "carrier", parent: "chest", child: "carrier",
          frame: { ...frame, position: { ...frame.position, get x() { ++placements; return 0; } } },
          motion: { type: "axes", axes: [{ id: "roll", motion: "turn", direction: Z, ...FREE }] },
        },
        ...bones.map((id) => ({
          id, parent: id === ARM ? "carrier" : "chest", child: id, frame,
          motion: {
            type: "ball" as const, axis: { x: 0, y: 1, z: 0 }, side: Z, x: FREE, y: FREE, twist: FREE,
          },
        })),
      ],
      couplings: [{
        id: "follow", type: "table", leader: { of: ARM, axis: "x" }, follower: { of: "carrier", axis: "roll" },
        rows: [-90, 0, 90].map((leader) => ({ leader, follower: share * leader })),
      }],
    },
    readings: bones.map((joint) => ({
      id: joint + ".reading", joint,
      axes: [{ id: "flexion", motion: "turn" as const, get direction() { ++directions; return Z; }, ...FREE }],
    })),
  };
  return { skin, counts: () => [placements, directions] };
}

test("two balls share one rest placement and prepare each clinical direction once", () => {
  const { skin, counts } = arms(0.5);
  const joints = listHumanClinicalJoints(skin);
  assert.deepEqual(counts(), [1, 2]);
  const left = joints.find(({ bone }) => bone === ARM)!;
  const right = joints.find(({ bone }) => bone === "rightUpperArm")!;
  const first = left.state({ flexion: 45 });
  assert.deepEqual(first.map(({ coordinate }) => coordinate.axis), ["x", "y", "twist"]);
  assert.ok(Math.abs(right.state({ flexion: -45 })[0]!.value + 45) < 1e-7);
  assert.ok(Math.abs(left.state({ flexion: -30 })[0]!.value + 20) < 1e-7);
  assert.ok(Math.abs(first[0]!.value - 30) < 1e-7);
  assert.deepEqual(left.state({ flexion: 45 }), first);
  assert.equal(counts()[1], 2);
});

test("stance and range keep both directions of the same coupled swing", () => {
  const { skin } = arms(0.5);
  const stand = prepareHumanCaptureStance(skin);
  const poses = listHumanRangePoses(skin, [ARM], 0);
  assert.equal(poses.length, 2);
  for (const [index, sign] of [-1, 1].entries()) {
    const values = stand({ [ARM]: [sign] });
    assert.ok(Math.abs(values[0]!.value - sign * 60) < 1e-7);
    assert.deepEqual(poses[index]!.values, values);
  }
});

test("an alternating carrier reports its unresolved turn and leaves the next request independent", () => {
  const { skin } = arms(1);
  const stand = prepareHumanCaptureStance(skin);
  assert.throws(() => stand({ [ARM]: [0.5] }), /leftUpperArm.*degrees after 60 passes/);
  assert.ok(Math.abs(stand({ rightUpperArm: [0.5] })[0]!.value - 45) < 1e-7);
});
