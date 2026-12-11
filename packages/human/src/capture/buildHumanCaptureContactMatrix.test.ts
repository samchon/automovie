import assert from "node:assert/strict";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMeshMorphTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanSkin } from "../internal/skin-rig/prepareHumanSkin";
import { createHumanSkinTubeFace } from "../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../internal/test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanCaptureContactPose } from "./IHumanCaptureContactPose";
import { buildHumanCaptureContactMatrix } from "./buildHumanCaptureContactMatrix";
import { listHumanCaptureContactPoses } from "./listHumanCaptureContactPoses";

/**
 * @evidence contracts/development/common.md#meaningful-documentation The speech view returns to the same jaw articulation after neutral.
 * @evidence contracts/development/testing.md#behavioral-verification The view seeks between a viseme and rest on a prepared polygon skin, independently of contact correction.
 * @evidence contracts/development/testing.md#independent-expectations The jaw of a separate Human pose instance is the measurement reference. Quaternion alignment ignores sign and allows double rounding.
 */
test("contact views place the measured jaw during speech and on return to rest", async (): Promise<void> => {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...createHumanSkinTubeFace(), contact: false },
  );
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(prepared.model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate(
    prepared.jointAxes,
    prepared.restFrames,
  );
  const probe: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const root: THREE.Group = new THREE.Group();
  root.add(instance.model.object);
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(root);
  const matrix: IAutoMovieRenderDrawScene = buildHumanCaptureContactMatrix({
    person: "tube",
    prepared,
    instance,
    root,
    scene,
    camera: new THREE.PerspectiveCamera(),
    raster: 128,
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  });
  try {
    const poses: IHumanCaptureContactPose[] = listHumanCaptureContactPoses(
      prepared.skeleton,
      (prepared.bodyMesh.targets ?? [])
        .filter((target: IAutoMovieMeshMorphTarget): boolean =>
          target.name.startsWith("viseme_"),
        )
        .map((target: IAutoMovieMeshMorphTarget): string => target.name),
    );
    const frames: string[] = poses.flatMap(
      (pose: IHumanCaptureContactPose): string[] =>
        pose.views.map((): string => pose.name),
    );
    for (const name of ["viseme_aa", "neutral", "viseme_aa"]) {
      const frame: number = frames.indexOf(name);
      assert.ok(frame >= 0);
      await matrix.seek(frame);
      assert.ok(
        probe.patch({
          expressionWeights: { viseme_aa: name === "neutral" ? 0 : 1 },
        }).success,
      );
      const expected: IAutoMovieQuaternion = probe
        .resolvedBones()
        .find(
          (bone: IAutoMovieResolvedBone): boolean => bone.bone === "jaw",
        )!.localRotation;
      const actual: THREE.Quaternion =
        instance.model.bones.get("jaw")!.quaternion;
      // Unit quaternion dot product is one up to sign and double rounding.
      assert.ok(
        1 -
          Math.abs(
            actual.dot(
              new THREE.Quaternion(
                expected.x,
                expected.y,
                expected.z,
                expected.w,
              ),
            ),
          ) <
          1e-12,
        name,
      );
    }
  } finally {
    probe.dispose();
    matrix.dispose();
  }
});
