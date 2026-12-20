import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryMeshRayQueryOperations as Ray,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { test } from "vitest";

import { viewPreparedMesh } from "../../internal/skin-rig/archive/viewPreparedMesh";
import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import { prepareHumanCapturePalmReach } from "./prepareHumanCapturePalmReach";

test("the cheek reach keeps the thumb outside the head before skin correction", (): void => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkinTube(false).skin;
  const { skeleton, jointAxes, restFrames } = prepared;
  const bones: IAutoMovieResolvedBone[] = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    skeleton,
    jointAxes,
    restFrames,
    AutoMovieGeometryKinematicsOperations.indexSkeletonTopology(skeleton),
  )({
    skeleton: skeleton.id,
    root: null,
    joints: prepareHumanCapturePalmReach(prepared)("cheek"),
  });
  const surface: ReturnType<typeof Ray.createMeshRayCaster> =
    Ray.createMeshRayCaster(viewPreparedMesh(prepared.bodyMesh));
  for (const name of ["rightThumbMetacarpal", "rightThumbProximal", "rightThumbDistal"]) {
    const { x, y, z } = bones.find(
      (bone: IAutoMovieResolvedBone): boolean => bone.bone === name,
    )!.worldPosition;
    // The tube has a single outer wall between the midline and the thumb.
    const wall: number | null = surface.nearest([x, y, 0], [0, 0, 1], Infinity);
    assert.ok(wall !== null && z >= wall, `${name} at ${z}, wall at ${wall}`);
  }
});
