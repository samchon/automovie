import assert from "node:assert/strict";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCaptureInstant,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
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
import { buildHumanCaptureContactMatrix } from "./buildHumanCaptureContactMatrix";

interface IContactView {
  matrix: IAutoMovieRenderDrawScene;
  instance: IAutoMovieRenderModelInstance;
  prepared: IAutoMovieHumanPreparedSkin;
}

function createContactView(): IContactView {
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
  return { matrix, instance, prepared };
}

/**
 * @evidence contracts/development/common.md#meaningful-documentation Both arms return to the sides of the trunk in frontal adduction.
 * @evidence contracts/development/testing.md#behavioral-verification Seek the rendered contact view and read the shoulder and elbow centres in the same world frame.
 * @evidence contracts/development/testing.md#independent-expectations Kapandji, The Shoulder, Fig. 4, defines the frontal endpoint with the humeri vertical. Each elbow must therefore have zero horizontal offset from its shoulder. One nanometre allows for floating-point joint composition.
 */
test("frontal adduction keeps both elbows below their own shoulders", async (): Promise<void> => {
  const { matrix, instance }: IContactView = createContactView();
  try {
    const frame: number = matrix.instants!.findIndex(
      (instant: IAutoMovieCaptureInstant): boolean =>
        instant.label === "arms-adducted | front",
    );
    assert.ok(frame >= 0);
    await matrix.seek(frame);
    for (const side of ["left", "right"] as const) {
      const shoulder: THREE.Vector3 = instance.model.bones
        .get(`${side}UpperArm`)!.getWorldPosition(new THREE.Vector3());
      const elbow: THREE.Vector3 = instance.model.bones
        .get(`${side}LowerArm`)!.getWorldPosition(new THREE.Vector3());
      const delta: THREE.Vector3 = elbow.sub(shoulder);
      assert.ok(delta.y < 0);
      assert.ok(
        Math.hypot(delta.x, delta.z) < 1e-9,
        `${side} arm offset ${delta.toArray()}`,
      );
    }
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A missing focus must not reuse a previous camera target.
 * @evidence contracts/development/testing.md#behavioral-verification A view loses its hips anchor after a successful seek.
 * @evidence contracts/development/testing.md#independent-expectations The neutral view frames the hips and must name that unavailable joint.
 */
test("neutral contact view reports a missing hips anchor", async (): Promise<void> => {
  const { matrix, instance }: IContactView = createContactView();
  try {
    await matrix.seek(0);
    const bones: Map<AutoMovieHumanoidBone, THREE.Object3D> =
      new Map(instance.model.bones);
    bones.delete("hips");
    instance.model.bones = bones;
    await assert.rejects(async (): Promise<void> => {
      await matrix.seek(0);
    }, /hips/);
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation The speech view returns to the same jaw articulation after silence and neutral.
 * @evidence contracts/development/testing.md#behavioral-verification The view seeks between a viseme and rest on a prepared polygon skin, independently of contact correction.
 * @evidence contracts/development/testing.md#independent-expectations The jaw of a separate Human pose instance is the measurement reference. Quaternion alignment ignores sign and allows double rounding.
 */
test("contact views place the measured jaw during speech and on return to rest", async (): Promise<void> => {
  const { matrix, instance, prepared }: IContactView = createContactView();
  const probe: IAutoMovieHumanSkinInstance = prepared.instantiate();
  try {
    for (const name of ["viseme_aa", "viseme_sil", "neutral", "viseme_aa"]) {
      const frame: number = matrix.instants!.findIndex(
        (instant: IAutoMovieCaptureInstant): boolean =>
          instant.label === `${name} | front`,
      );
      assert.ok(frame >= 0, `Missing front contact view of ${name}`);
      await matrix.seek(frame);
      if (name === "viseme_sil") matrix.marks!(frame);
      assert.ok(
        probe.patch({
          expressionWeights: { viseme_aa: name === "viseme_aa" ? 1 : 0 },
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
