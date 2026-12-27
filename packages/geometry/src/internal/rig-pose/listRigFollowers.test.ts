import assert from "node:assert/strict";
import { test } from "vitest";

import { listRigFollowers, numberRig } from "../../operations/AutoMovieGeometryRigPoseOperations";

test("a stated coordinate stays free of its coupling without renumbering the others", (): void => {
  const rig = numberRig({
    type: "rig",
    id: "hinges",
    links: ["base", "arm"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [{
      id: "arm",
      parent: "base",
      child: "arm",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: {
        type: "axes",
        axes: ["x", "y", "z"].map((id, index) => ({
          id, motion: "turn" as const, range: null, rest: 0,
          direction: { x: +(index === 0), y: +(index === 1), z: +(index === 2) },
        })),
      },
    }],
    couplings: ["z", "y"].map((axis) => ({
      type: "table" as const,
      id: axis,
      leader: { of: "arm", axis: "x" },
      follower: { of: "arm", axis },
      rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }],
    })),
  });
  assert.deepEqual(listRigFollowers(rig, new Set()), [2, 1]);
  assert.deepEqual(listRigFollowers(rig, new Set([2])), [-1, 1]);
});
