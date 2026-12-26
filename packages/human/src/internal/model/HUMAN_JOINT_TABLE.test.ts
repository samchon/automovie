import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_JOINT_TABLE } from "./HUMAN_JOINT_TABLE";
import { humanBranches } from "./humanBranches";

describe("HUMAN_JOINT_TABLE", (): void => {
  test("contains every anatomical joint from humanBranches with matching side, mirror and parent", (): void => {
    humanBranches((region, side, initialParent, stations) => {
      let parent: string | null = initialParent;
      for (const group of stations) {
        for (const bone of group) {
          const row = HUMAN_JOINT_TABLE.get(bone);
          assert.ok(row !== undefined, `missing row for ${bone}`);
          assert.equal(row.region, region);
          assert.equal(row.side, side);
          assert.equal(row.parent, parent);
          if (side === null) {
            assert.equal(row.mirror, bone);
          } else {
            const opposite = HUMAN_JOINT_TABLE.get(row.mirror);
            assert.ok(opposite !== undefined, `missing mirror ${row.mirror}`);
            assert.equal(opposite.mirror, bone);
            assert.equal(opposite.part, row.part);
            assert.equal(opposite.side, side === "left" ? "right" : "left");
          }
          parent = bone;
        }
      }
    });
  });

  test("records toe indices, carriers and segment frames", (): void => {
    assert.equal(HUMAN_JOINT_TABLE.get("leftHalluxProximal")?.toeIndex, 0);
    assert.equal(HUMAN_JOINT_TABLE.get("rightToe5Distal")?.toeIndex, 4);
    assert.equal(HUMAN_JOINT_TABLE.get("leftHand")?.toeIndex, null);
    assert.equal(HUMAN_JOINT_TABLE.get("leftToes")?.segment, "foot");
    assert.equal(HUMAN_JOINT_TABLE.get("rightToes")?.mirror, "leftToes");
    assert.equal(HUMAN_JOINT_TABLE.get("leftUpperArm")?.segment, "humerus");
    assert.equal(HUMAN_JOINT_TABLE.get("rightLittleDistal")?.segment, "pinky.distal");
    assert.equal(HUMAN_JOINT_TABLE.get("leftUpperLid")?.parent, "leftEye");
    assert.equal(HUMAN_JOINT_TABLE.get("rightLowerLid")?.mirror, "leftLowerLid");
  });
});
