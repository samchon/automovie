import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareNeutralChildDirection } from "./prepareNeutralChildDirection";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

function link(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
): IAutoMovieBone {
  return {
    bone,
    parent,
    rest: {
      translation: { x, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    constraint: null,
  };
}

// hips(0,1) → spine(0,1) → head(2,0).
const BODY: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    link("hips", null, 0, 1),
    link("spine", "hips", 0, 1),
    link("head", "spine", 2, 0),
  ],
};

const RIG = prepareSkeletonRig(BODY, undefined, undefined, indexSkeletonTopology(BODY));

describe("prepareNeutralChildDirection", () => {
  test("turns the child's rest offset by the joint's articulation alone", () => {
    const direction = prepareNeutralChildDirection(RIG, "spine", "head")!;
    assert.deepEqual(direction({ flexion: null, abduction: null, twist: null }), {
      x: 2,
      y: 0,
      z: 0,
    });
    // Twist 90° about +Y turns (2, 0, 0) to (0, 0, -2).
    const turned = direction({ flexion: null, abduction: null, twist: 90 });
    assert.ok(Math.abs(turned.x) <= 1e-15);
    assert.equal(turned.y, 0);
    assert.ok(Math.abs(turned.z + 2) <= 1e-15);
  });

  test("binds nothing for a root joint or a child that is not direct", () => {
    assert.equal(prepareNeutralChildDirection(RIG, "hips", "spine"), undefined);
    assert.equal(prepareNeutralChildDirection(RIG, "hips", "head"), undefined);
  });
});
