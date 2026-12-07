import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { resolveCenterOfMass } from "./resolveCenterOfMass";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const YAW_90: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    rest: { translation: { x, y, z }, rotation, scale: { x: 1, y: 1, z: 1 } },
    constraint: null,
  };
}

describe("resolveCenterOfMass", (): void => {
  test("expresses neutral body-frame segment centres in composed rest bone frames", (): void => {
    // Hips at (0, 1, 0) turned +90 about +Y; spine offset (1, 0.5, 0) in hips frame
    // lands at world (0, 1.5, -1) with world rotation YAW_90.
    const skeleton: IAutoMovieSkeleton = {
      id: "rig",
      bones: [
        bone("hips", null, 0, 1, 0, YAW_90),
        bone("spine", "hips", 1, 0.5, 0, IDENTITY),
      ],
    };
    // Segment neutral sits at (0, 1.5, -1) with local CoM (0, 0, -0.2) -> neutral world (0, 1.5, -1.2).
    // Inverse YAW_90 maps world offset (0, 0, -0.2) back to (+0.2, 0, 0) in the spine's rest frame.
    const profile: IAutoMoviePhysicalProfile = {
      id: "rig",
      mass: 5,
      centerOfMass: { x: 0, y: 1.5, z: -1.2 },
      segments: [
        {
          bone: "spine",
          neutral: { position: { x: 0, y: 1.5, z: -1 }, rotation: IDENTITY },
          mass: 5,
          centerOfMass: { x: 0, y: 0, z: -0.2 },
          inertia: { x: 1, y: 2, z: 3 },
          inertiaRotation: IDENTITY,
          shapes: [],
        },
      ],
      joints: [],
      materials: [],
      provenance: "synthetic unit fixture",
    };
    const model = resolveCenterOfMass(skeleton, profile);
    assert.equal(model.mass, 5);
    const seg = model.segments[0]!;
    assert.equal(seg.bone, "spine");
    assert.ok(Math.abs(seg.point.x - 0.2) <= 1e-12);
    assert.ok(Math.abs(seg.point.y) <= 1e-12);
    assert.ok(Math.abs(seg.point.z) <= 1e-12);
    assert.ok(Math.abs(seg.axes.y + Math.SQRT1_2) <= 1e-12 && Math.abs(seg.axes.w - Math.SQRT1_2) <= 1e-12);
  });
});
