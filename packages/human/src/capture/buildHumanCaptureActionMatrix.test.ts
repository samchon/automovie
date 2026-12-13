import assert from "node:assert/strict";
import { AutoMovieEngineArkitChannels } from "@automovie/engine";
import type {
  IAutoMovieCaptureInstant,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanSkin } from "../internal/skin-rig/prepareHumanSkin";
import { createHumanSkinTubeFace } from "../internal/test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../internal/test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../internal/test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanVisemeScene } from "./viseme/IHumanVisemeScene";
import { buildHumanCaptureBodyMatrix } from "./buildHumanCaptureBodyMatrix";
import type { IHumanCaptureExpressionFrame } from "./IHumanCaptureExpressionFrame";
import { buildHumanCaptureActionMatrix } from "./buildHumanCaptureActionMatrix";
import { listHumanCaptureExpressionFrames } from "./listHumanCaptureExpressionFrames";

interface IActionView {
  matrix: IHumanCaptureActionScene;
  instance: IAutoMovieRenderModelInstance;
  prepared: IAutoMovieHumanPreparedSkin;
  seek(label: string): Promise<void>;
}

function createView(
  kind: Parameters<typeof buildHumanCaptureActionMatrix>[1] | "matrix" | "closeups",
): IActionView {
  const face: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(),
    createHumanSkinTubeFrames(),
    { ...face, contact: false },
  );
  let model: IAutoMovieModel = prepared.model;
  if (kind === "expression-matrix" || kind === "mouth-matrix") {
    // The tube lacks a facial surface. Bind both a named expression and
    // its independent channel witnesses alongside the eye rotation.
    const targets: IAutoMovieMeshMorphTarget[] = [...(prepared.bodyMesh.targets ?? [])];
    for (const name of kind === "mouth-matrix" ? ["mouthClose"] : ["eyeBlinkLeft", "mouthSmileRight", "happy"])
      if (!targets.some((target: IAutoMovieMeshMorphTarget): boolean => target.name === name))
        targets.push({ name, indices: [0], positions: [0, 0.001, 0], normals: null });
    model = {
      ...model,
      parts: model.parts.map((part: IAutoMovieModelPart): IAutoMovieModelPart =>
        part.id !== "body" ? part : {
          ...part,
          geometry: { type: "mesh", mesh: { ...prepared.bodyMesh, targets } },
        },
      ),
    };
  }
  const subject: IAutoMovieHumanPreparedSkin = model === prepared.model ? prepared : { ...prepared, model };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate(
    prepared.jointAxes, prepared.restFrames,
  );
  const root: THREE.Group = new THREE.Group();
  root.rotation.y = -Math.PI / 2;
  root.add(instance.model.object);
  const scene: THREE.Scene = new THREE.Scene().add(root);
  root.updateMatrixWorld(true);
  const box: THREE.Box3 = new THREE.Box3().setFromObject(root);
  const size: number = box.getSize(new THREE.Vector3()).length();
  const input: IHumanVisemeScene = {
    person: "tube", prepared: subject, instance, root, scene, mouth: face.mouth,
    camera: new THREE.PerspectiveCamera(35, 1, 0.05, 20),
    raster: 128,
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  };
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const matrix: IHumanCaptureActionScene = kind === "matrix" || kind === "closeups"
    ? buildHumanCaptureBodyMatrix(input, kind, centre, size)
    : buildHumanCaptureActionMatrix(input, kind, centre, size);
  const times: Map<string, number> = new Map();
  for (const instant of matrix.instants!) times.set(instant.label, instant.seconds);
  assert.equal(times.size, matrix.instants!.length);
  return {
    matrix, instance, prepared: subject,
    seek: async (label: string): Promise<void> => {
      const seconds: number | undefined = times.get(label);
      assert.notEqual(seconds, undefined, label);
      await matrix.seek(seconds!);
    },
  };
}

/**
 * @evidence contracts/development/common.md#meaningful-documentation Full-strength comparison footage is indexed by the original camera sequence.
 * @evidence contracts/development/testing.md#behavioral-verification Compare the public instants with the original frame selector and seek from a full opening through a half opening to rest.
 * @evidence contracts/development/testing.md#independent-expectations A unit jaw rotation has twice the angular extent of a half-weight input. Returning to rest recovers the original rotation from either camera.
 */
test("expression sweeps retain the original cameras and place partial channels", async (): Promise<void> => {
  const { matrix, instance, prepared, seek }: IActionView = createView("expression-matrix");
  try {
    const targetsAtFullWeight: Set<string> = new Set(AutoMovieEngineArkitChannels);
    const targets: Set<string> = new Set(targetsAtFullWeight);
    for (const part of prepared.model.parts)
      if (part.geometry.type === "mesh")
        for (const target of part.geometry.mesh.targets ?? [])
          if ((target.driver ?? null) === null) targets.add(target.name);
    const original: IHumanCaptureExpressionFrame[] = listHumanCaptureExpressionFrames([...targets]);
    for (const [index, frame] of original.entries()) {
      const name: string = frame.target === null
        ? frame.preset === null ? "neutral" : "preset " + frame.preset
        : targetsAtFullWeight.has(frame.target) ? frame.target + " 1" : frame.target;
      assert.equal(matrix.instants![index]!.label, `${name} | face | ${frame.view.name}`);
    }
    const jaw: THREE.Quaternion = instance.model.bones.get("jaw")!.quaternion;
    await seek("neutral | face | front");
    const rest: THREE.Quaternion = jaw.clone();
    await seek("jawOpen 1 | face | front");
    const full: number = rest.angleTo(jaw);
    await seek("jawOpen 0.5 | body | back-left");
    assert.ok(full > 0 && Math.abs(2 * rest.angleTo(jaw) - full) < 1e-6);
    await seek("neutral | body | below");
    assert.ok(rest.angleTo(jaw) < 1e-6);
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation Looking down with closed lids must leave the actor's smile in place.
 * @evidence contracts/development/testing.md#behavioral-verification Seek the combined face and return to neutral. Read the eye bone, named expression and independent channel influences on the rendered geometry.
 * @evidence contracts/development/testing.md#independent-expectations The gaze must rotate the eye without losing any morph. Neutral must restore the resting orientation and clear all three weights. Allow one microradian or one part per million for rotation and influence rounding.
 */
test("the viewer holds the smile and blink while turning the eyes", async (): Promise<void> => {
  const { matrix, instance, seek }: IActionView = createView("expression-matrix");
  try {
    const eye: THREE.Quaternion = instance.model.bones.get("leftEye")!.quaternion;
    await seek("neutral | face | front");
    const rest: THREE.Quaternion = eye.clone();
    for (const active of [true, false]) {
      await seek(active ? "happy lookDown blink | face | right" : "neutral | body | back");
      assert.equal(eye.angleTo(rest) > 1e-6, active);
      const seen: Set<string> = new Set();
      instance.model.object.traverse((object: THREE.Object3D): void => {
        if (!(object instanceof THREE.Mesh)) return;
        const mesh: THREE.Mesh = object;
        for (const name of ["eyeBlinkLeft", "mouthSmileRight", "happy"]) {
          const index: number | undefined = mesh.morphTargetDictionary?.[name];
          if (index === undefined) continue;
          seen.add(name);
          assert.ok(Math.abs(mesh.morphTargetInfluences![index]! - Number(active)) < 1e-6, name);
        }
      });
      assert.equal(seen.size, 3);
    }
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation Jaw openings are requested in millimetres and must survive a change of camera.
 * @evidence contracts/development/testing.md#behavioral-verification Read the rendered hinge rotation at two excursions and after a return to the closed mouth.
 * @evidence contracts/development/testing.md#independent-expectations Rotate a radius vector at the prepared incisor reach and measure the distance between its endpoints. One micrometre allows numeric rounding in the rotation.
 */
test("mouth views realize the incisor excursions on the prepared jaw", async (): Promise<void> => {
  const { matrix, instance, prepared, seek }: IActionView = createView("mouth-matrix");
  try {
    const jaw: THREE.Quaternion = instance.model.bones.get("jaw")!.quaternion;
    await seek("opening 0 mm | mouth | front");
    const rest: THREE.Quaternion = jaw.clone();
    for (const opening of [26.5, 13.2, 0]) {
      await seek(`opening ${opening} mm | body | front-right`);
      const radius: THREE.Vector3 = new THREE.Vector3(prepared.jaw.reach, 0, 0);
      const moved: THREE.Vector3 = radius.clone().applyAxisAngle(
        new THREE.Vector3(0, 0, 1), rest.angleTo(jaw),
      );
      assert.ok(Math.abs(radius.distanceTo(moved) - opening) < 0.001);
    }
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation Moving an arm overhead must preserve the full speech timeline.
 * @evidence contracts/development/testing.md#behavioral-verification Seek both reaches through the front face camera and compare the local jaw trajectory and wrist height.
 * @evidence contracts/development/testing.md#independent-expectations The two-second line at 24 fps has 48 consecutive samples per camera. Its jaw moves through the same angles in either reach. The overhead wrist clears the head. Across the chest, the right index finger reaches the actor's left side, toward positive world X.
 */
test("both reaches speak the same line without an intervening camera cut", async (): Promise<void> => {
  const { matrix, instance }: IActionView = createView("combined-matrix");
  try {
    const rotations: THREE.Quaternion[] = [];
    for (const reach of ["arm-across-chest", "arm-overhead-abduction"]) {
      const rows: IAutoMovieCaptureInstant[] = matrix.instants!.filter(
        (row: IAutoMovieCaptureInstant): boolean =>
          row.label.startsWith(reach + " phrase ") && row.label.endsWith(" | face | front"),
      );
      assert.equal(rows.length, 48);
      for (const [frame, row] of rows.entries()) {
        assert.ok(Math.abs(row.seconds - rows[0]!.seconds - frame / 24) < 1e-12);
        await matrix.seek(row.seconds);
        const jaw: THREE.Quaternion = instance.model.bones.get("jaw")!.quaternion;
        if (reach === "arm-across-chest") rotations.push(jaw.clone());
        else assert.ok(rotations[frame]!.angleTo(jaw) < 1e-6);
      }
      const wrist: THREE.Vector3 = instance.model.bones.get("rightHand")!.getWorldPosition(new THREE.Vector3());
      const head: THREE.Vector3 = instance.model.bones.get("head")!.getWorldPosition(new THREE.Vector3());
      assert.equal(wrist.y > head.y, reach === "arm-overhead-abduction");
      if (reach === "arm-across-chest") {
        const finger: THREE.Vector3 = instance.model.bones.get("rightIndexDistal")!.getWorldPosition(new THREE.Vector3());
        const chest: THREE.Vector3 = instance.model.bones.get("chest")!.getWorldPosition(new THREE.Vector3());
        assert.ok(finger.x > chest.x, `finger ${finger.x}, chest ${chest.x}`);
      }
    }
    assert.ok(rotations.some((q: THREE.Quaternion): boolean => q.angleTo(rotations[0]!) > 1e-6));
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A narrow field used for a regional comparison can crop the next face or body view.
 * @evidence contracts/development/testing.md#behavioral-verification Visit the two armpit folds, returning to a speech portrait and a whole-body shot after zooming in.
 * @evidence contracts/development/testing.md#independent-expectations The portrait and full figure use the original 35 degree field. A marker at half that angle on the camera's right must project onto its right edge. A regional view must magnify the same marker beyond the edge.
 */
test("combined views reset the projection after each regional zoom", async (): Promise<void> => {
  const { matrix, seek }: IActionView = createView("combined-matrix");
  const { camera }: IHumanCaptureActionScene = matrix;
  const marker: THREE.Vector3 = new THREE.Vector3();
  const half: number = Math.tan(35 * Math.PI / 360);
  try {
    for (const [view, regional] of [
      ["axilla | below-front-right", true],
      ["face | front", false],
      ["axilla | below-back-right", true],
      ["body | front", false],
    ] as const) {
      await seek("arm-overhead-abduction phrase 0 | " + view);
      marker.set(half, 0, -1).applyMatrix4(camera.matrixWorld).project(camera);
      assert.ok(regional ? marker.x > 1 : Math.abs(marker.x - 1) < 1e-9, view);
    }
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A joint comparison must retain every requested angle in both the whole figure and the face close-up.
 * @evidence contracts/development/testing.md#behavioral-verification Visit every isolated head, eye and jaw frame, comparing the rendered local bone with its neutral orientation. Return to the first such frame after the complete sweep.
 * @evidence contracts/development/testing.md#independent-expectations A turn on a single clinical axis changes the local orientation by the magnitude of the angle, independently of the axis convention. Allow one microradian for quaternion round-off.
 */
test.each(["matrix", "closeups"] as const)(
  "the %s viewer preserves isolated head, jaw and eye angles",
  async (kind: "matrix" | "closeups"): Promise<void> => {
    const { matrix, instance, seek }: IActionView = createView(kind);
    try {
      await seek(`neutral | ${kind === "matrix" ? "body" : "face"} | front`);
      for (const bone of ["head", "jaw", "rightEye", "leftEye"] as const) {
        const current: THREE.Quaternion = instance.model.bones.get(bone)!.quaternion;
        const rest: THREE.Quaternion = current.clone();
        const indexes: number[] = [];
        for (const [index, frame] of matrix.frames.entries()) {
          const joints: typeof frame.action.sample.pose.joints = frame.action.sample.pose.joints;
          if (joints.length === 1 && joints[0]!.bone === bone) indexes.push(index);
        }
        assert.ok(indexes.length > 0, bone);
        for (const index of [...indexes, indexes[0]!]) {
          const { action }: (typeof matrix.frames)[number] = matrix.frames[index]!;
          const { flexion, abduction, twist }: (typeof action.sample.pose.joints)[number] =
            action.sample.pose.joints[0]!;
          const angle: number = Math.hypot(flexion ?? 0, abduction ?? 0, twist ?? 0);
          await matrix.seek(matrix.instants![index]!.seconds);
          assert.ok(Math.abs(rest.angleTo(current) - angle * Math.PI / 180) < 1e-6, action.name);
        }
      }
    } finally {
      matrix.dispose();
    }
  },
);

/**
 * @evidence contracts/development/common.md#meaningful-documentation Forward flexion at the shoulder does not establish that the hand crosses the chest.
 * @evidence contracts/development/testing.md#behavioral-verification Seek the fitted chest reach in the full figure and in the wrist view. Read the fingertip and trunk after applying the pose.
 * @evidence contracts/development/testing.md#independent-expectations On this forward-facing rig the right hand begins on the negative X side. Its index finger must pass the midline toward positive X.
 */
test.each(["matrix", "closeups"] as const)(
  "the %s viewer takes the right hand across the chest",
  async (kind: "matrix" | "closeups"): Promise<void> => {
    const { matrix, instance, seek }: IActionView = createView(kind);
    try {
      const focus: string = kind === "matrix" ? "body" : "wrist";
      for (const action of ["neutral", "arm-across-chest", "neutral"]) {
        await seek(`${action} | ${focus} | front`);
        const finger: THREE.Vector3 = instance.model.bones.get("rightIndexDistal")!.getWorldPosition(new THREE.Vector3());
        const chest: THREE.Vector3 = instance.model.bones.get("chest")!.getWorldPosition(new THREE.Vector3());
        const offset: number = finger.x - chest.x;
        assert.ok(action === "neutral" ? offset < 0 : offset > 0, `${action} finger offset ${offset}`);
      }
    } finally {
      matrix.dispose();
    }
  },
);

/**
 * @evidence contracts/development/common.md#meaningful-documentation A lip seal can oppose a rotating mandible.
 * @evidence contracts/development/testing.md#behavioral-verification Seek the same aperture with different closure weights. Read the hinge and rendered lip influence after each seek.
 * @evidence contracts/development/testing.md#independent-expectations Holding the jaw control fixed preserves its angle. Only the lip influence grows at the second full opening. Returning to rest resets both.
 */
test("the mouth viewer keeps lip closure independent of jaw rotation", async (): Promise<void> => {
  const { matrix, instance, seek }: IActionView = createView("mouth-matrix");
  try {
    const jaw: THREE.Quaternion = instance.model.bones.get("jaw")!.quaternion;
    await seek("opening 0 mm | mouth | front");
    const rest: THREE.Quaternion = jaw.clone();
    const openings: number[] = [];
    for (const [label, expected] of [
      ["jawOpen 0.5 mouthClose 0.5", 0.5],
      ["jawOpen 1 mouthClose 0.5", 0.5],
      ["jawOpen 1 mouthClose 1", 1],
      ["opening 0 mm", 0],
    ] as const) {
      await seek(label + " | mouth | front");
      openings.push(rest.angleTo(jaw));
      let found: boolean = false;
      instance.model.object.traverse((object: THREE.Object3D): void => {
        if (!(object instanceof THREE.Mesh)) return;
        const mesh: THREE.Mesh = object;
        const index: number | undefined = mesh.morphTargetDictionary?.mouthClose;
        if (index === undefined) return;
        found = true;
        assert.ok(Math.abs(mesh.morphTargetInfluences![index]! - expected) < 1e-6, label);
      });
      assert.ok(found);
    }
    assert.ok(openings[0]! > 0);
    assert.ok(Math.abs(2 * openings[0]! - openings[1]!) < 1e-6);
    assert.ok(Math.abs(openings[1]! - openings[2]!) < 1e-6);
    assert.ok(openings[3]! < 1e-6);
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A close-up's field at the joint and the lens position are independent.
 * @evidence contracts/development/testing.md#behavioral-verification Seek axial and oblique close-ups on both sides, then return to a lateral view. Project the same marker on the focus plane and at the front of the drawn tube.
 * @evidence contracts/development/testing.md#independent-expectations A camera above the foot cannot cut the calf. A camera below the shoulder cannot enter the trunk. The ankle and toe joints span the foot. A focus-plane marker halfway to the original image edge must stay at half width, including after the lens moves. At the foremost surface of these tubes it must still lie inside the frame.
 */
test("the close-up viewer keeps the lens outside the posed surface at constant focal scale", async (): Promise<void> => {
  const { matrix, instance, seek }: IActionView = createView("closeups");
  const { camera }: IHumanCaptureActionScene = matrix;
  const point: THREE.Vector3 = new THREE.Vector3();
  const cuts: string[] = [];
  try {
    for (const side of ["left", "right"] as const) {
      const prefix: string = side === "left" ? "left-" : "";
      for (const [region, bone, view, distance] of [
        ["foot", `${side}Foot`, "above", 0.5],
        ["foot", `${side}Foot`, `above-${side}`, 0.5],
        ["axilla", `${side}UpperArm`, "below", 0.55],
        ["axilla", `${side}UpperArm`, `below-${side}`, 0.55],
        ["axilla", `${side}UpperArm`, `below-front-${side}`, 0.55],
        ["axilla", `${side}UpperArm`, `below-back-${side}`, 0.55],
        ["foot", `${side}Foot`, side, 0.5],
      ] as const) {
        const label: string = `neutral | ${prefix}${region} | ${view}`;
        await seek(label);
        const aim: THREE.Vector3 = instance.model.bones.get(bone)!.getWorldPosition(new THREE.Vector3());
        if (region === "foot")
          aim.lerp(instance.model.bones.get(`${side}Toes`)!.getWorldPosition(point), 0.5);
        const offset: number = distance * Math.tan(35 * Math.PI / 360) / 2;
        const marker: THREE.Vector3 = new THREE.Vector3(offset, 0, 0)
          .applyQuaternion(camera.quaternion).add(aim).project(camera);
        if (!(Math.abs(marker.x - 0.5) < 1e-9 && Math.abs(marker.y) < 1e-9))
          cuts.push(label + " marker " + marker.toArray().join(", "));
        let closest: number = Infinity;
        instance.model.object.traverseVisible((object: THREE.Object3D): void => {
          if (!(object instanceof THREE.Mesh)) return;
          for (let i: number = 0; i < object.geometry.getAttribute("position").count; ++i) {
            object.getVertexPosition(i, point);
            point.applyMatrix4(object.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
            closest = Math.min(closest, -point.z);
          }
        });
        if (!(closest >= camera.near - 1e-9)) cuts.push(label + " at " + closest);
        // A near-safe camera can still magnify the foreground enough
        // for a foot to fill the entire view of the shoulder.
        const foreground: THREE.Vector3 = point.set(offset, 0, -closest)
          .applyMatrix4(camera.matrixWorld).project(camera);
        if (!(Math.abs(foreground.x) < 1))
          cuts.push(label + " foreground " + foreground.x);
      }
    }
    assert.deepEqual(cuts, []);
  } finally {
    matrix.dispose();
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation A wrist-centred close-up can cut off the fingertips while still containing the wrist.
 * @evidence contracts/development/testing.md#behavioral-verification Project every vertex of the independent finger and foot tubes from their four standard viewing directions.
 * @evidence contracts/development/testing.md#independent-expectations A point is inside the camera only when all three normalized coordinates are inside the unit cube. The material chart identifies the complete tube independently of the lens calculation.
 */
test("terminal limb cameras retain the entire finger and foot surfaces", async (): Promise<void> => {
  const { matrix, instance, prepared, seek }: IActionView = createView("closeups");
  const point: THREE.Vector3 = new THREE.Vector3();
  const violations: string[] = [];
  try {
    const object: THREE.Object3D = instance.model.parts.get("body")!;
    for (const side of ["right", "left"] as const) {
      const prefix: string = side === "left" ? "left-" : "";
      const suffix: string = side === "left" ? ".mirror" : "";
      for (const [region, owner, views] of [
        ["hand", "finger.index", ["front", "back", side, "below"]],
        ["foot", "foot", [side, "front", "above", "below"]],
      ] as const) {
        const target: number = prepared.owners.indexOf(owner + suffix);
        assert.ok(target >= 0);
        for (const view of views) {
          const label: string = `neutral | ${prefix}${region} | ${view}`;
          await seek(label);
          let maximum: number = -Infinity;
          object.traverseVisible((mesh: THREE.Object3D): void => {
            if (!(mesh instanceof THREE.Mesh)) return;
            const sources: Int32Array | undefined = mesh.geometry.userData.automovieSourceVertices;
            for (let i: number = 0; i < mesh.geometry.getAttribute("position").count; ++i) {
              if (prepared.coordinates[3 * (sources?.[i] ?? i)] !== target) continue;
              mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).project(matrix.camera);
              maximum = Math.max(maximum, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
            }
          });
          if (!(maximum >= 0 && maximum < 1)) violations.push(label + " at " + maximum);
        }
      }
    }
    assert.deepEqual(violations, []);
  } finally {
    matrix.dispose();
  }
});
