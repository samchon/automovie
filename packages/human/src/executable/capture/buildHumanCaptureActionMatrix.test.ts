import { AutoMovieGeometryArkitChannels } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  IAutoMovieCaptureInstant,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";
import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../../internal/test/skin-rig/createHumanSkinTubeFace";
import { M_AVERAGE } from "../../internal/test/people/M_AVERAGE";
import { prepareHumanGarmentTube } from "../../internal/test/skin-rig/prepareHumanGarmentTube";
import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanVisemeScene } from "./viseme/IHumanVisemeScene";
import { buildHumanCaptureBodyMatrix } from "./buildHumanCaptureBodyMatrix";
import type { IHumanCaptureExpressionFrame } from "./IHumanCaptureExpressionFrame";
import { buildHumanCaptureActionMatrix } from "./buildHumanCaptureActionMatrix";
import { listHumanCaptureExpressionFrames } from "./listHumanCaptureExpressionFrames";
import { listHumanCaptureMouthActions } from "./listHumanCaptureMouthActions";
import { prepareHumanCaptureTouch } from "./prepareHumanCaptureTouch";
import { buildHumanUnderwearMatrix } from "./underwear/buildHumanUnderwearMatrix";
import { describeHumanGarmentCoverage } from "./underwear/describeHumanGarmentCoverage";
import { prepareHumanUnderwearMount } from "./underwear/prepareHumanUnderwearMount";

test("registered mouth captures sample lower edge travel and omit unavailable guidance", (): void => {
  const { skin } = prepareHumanSkinTube(false);
  const maximum: number = 60;
  const phase: number = 0.04;
  const flexionLimit: number =
    (phase + 2 * Math.asin(Math.sqrt(maximum * maximum - 9) / 200)) * 180 / Math.PI;
  const travel: number = 200 * Math.sin(flexionLimit * Math.PI / 360);
  const actions: ReturnType<typeof listHumanCaptureMouthActions> = listHumanCaptureMouthActions({
    skeleton: skin.skeleton,
    tongueMotions: skin.tongueMotions,
    jaw: {
      type: "central-edge-ruler-v2", source: "measured", observation: "trial",
      maximum, flexionLimit, phase, minimumDistance: 3, diameter: 200,
      neutral: Math.hypot(3, 200 * Math.sin(phase / 2)),
      reach: 100, protrusion: 0, lateral: 0, left: 0, right: 0, travel,
    },
  });
  const openings: number[] = [];
  for (const action of actions) {
    if (!action.jaw) continue;
    assert.equal(action.jaw.lateralExcursion, undefined);
    assert.equal(action.jaw.protrusion, undefined);
    openings.push(action.jaw.opening!);
  }
  assert.equal(openings.length, 5);
  assert.equal(openings[0], 0);
  assert.ok(Math.abs(openings[4]! - travel) < 1e-10);
  for (let i: number = 1; i < openings.length; ++i)
    assert.ok(openings[i]! > openings[i - 1]!);
});

/** The tube has the joints of a person and none of the surface, so an average person gives its touches. */
const touch: ReturnType<typeof prepareHumanCaptureTouch> = prepareHumanCaptureTouch(M_AVERAGE.params);

interface IActionView {
  matrix: IHumanCaptureActionScene;
  instance: IAutoMovieRenderModelInstance;
  prepared: IAutoMovieHumanPreparedSkin;
  seek(label: string): Promise<void>;
}

function createView(
  kind: Parameters<typeof buildHumanCaptureActionMatrix>[1] | "matrix" | "closeups" |
    Parameters<typeof buildHumanUnderwearMatrix>[3],
  protocol?: "report-dressed",
  bitragionMm?: [number, number, number],
): IActionView {
  const face: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const prepared: IAutoMovieHumanPreparedSkin = protocol === "report-dressed"
    ? prepareHumanGarmentTube()
    : prepareHumanSkinTube(false).skin;
  let model: IAutoMovieModel = prepared.model;
  if (kind === "expression-matrix" || kind === "mouth-matrix" || kind === "blink-matrix") {
    // The tube lacks a facial surface. Bind both a named expression and
    // its independent channel witnesses alongside the eye rotation.
    const targets: IAutoMovieMeshMorphTarget[] = [...(prepared.bodyMesh.targets ?? [])];
    for (const name of kind === "mouth-matrix" ? ["mouthClose"] : ["eyeBlinkLeft", "eyeBlinkRight", "mouthSmileRight", "happy"])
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
    ...(bitragionMm === undefined ? {} : { bitragionMm }),
    camera: new THREE.PerspectiveCamera(35, 1, 0.05, 20),
    raster: 128,
    touch,
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  };
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const matrix: IHumanCaptureActionScene = typeof kind === "function"
    ? buildHumanUnderwearMatrix(input, centre, size, kind, protocol)
    : kind === "matrix" || kind === "closeups"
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

test("fitted layers follow posed knees once per pose and hide incomplete placements", async (): Promise<void> => {
  const knees: THREE.Vector3[] = [];
  let hideTop: boolean = false;
  let disposed: boolean = false;
  const { matrix, instance }: IActionView = createView((
    _prepared: IAutoMovieHumanPreparedSkin,
    current: IAutoMovieRenderModelInstance,
    choice: IAutoMovieHumanUnderwear,
  ) => {
    const body: THREE.Object3D | undefined = current.model.parts.get("body");
    assert.ok(body instanceof THREE.SkinnedMesh);
    assert.ok(body.material instanceof THREE.MeshStandardMaterial);
    assert.ok(body.matrixWorld.equals(current.model.object.matrixWorld));
    assert.equal(body.material.vertexColors, false);
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: choice.color });
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
    const top: THREE.Mesh = new THREE.Mesh(geometry, material);
    const bottom: THREE.Mesh = new THREE.Mesh(geometry, material);
    top.name = `underwear.${choice.top}`;
    bottom.name = `underwear.${choice.bottom}`;
    current.model.object.add(top, bottom);
    return {
      update(): void {
        top.visible = !hideTop;
        knees.push(current.model.bones.get("rightLowerLeg")!.getWorldPosition(new THREE.Vector3()));
      },
      dispose(): void {
        disposed = true;
        current.model.object.remove(top, bottom);
        material.dispose();
        geometry.dispose();
      },
    };
  });
  const root: THREE.Object3D = instance.model.object.parent!;
  try {
    assert.equal(root.visible, false);
    for (const time of [0, 1, 2, 3]) await matrix.seek(time);
    assert.equal(root.visible, true);
    assert.equal(knees.length, 1);
    await matrix.seek(4);
    await matrix.seek(5);
    assert.ok(knees[0]!.distanceTo(knees[1]!) > 0.01);
    assert.ok(knees[1]!.distanceTo(knees[2]!) > 0.01);
    hideTop = true;
    await assert.rejects(matrix.seek(6), /opaque garment surface underwear\.bra/u);
    assert.equal(root.visible, false);
    hideTop = false;
    await matrix.seek(7);
    assert.equal(root.visible, true);
    assert.equal(knees.length, 5);
    assert.ok(knees[2]!.distanceTo(knees[4]!) < 1e-12);
  } finally {
    matrix.dispose();
  }
  assert.ok(disposed);
});

test("dressed report follows posed thighs and excludes wrist and finger joins at waist level", async (): Promise<void> => {
  const { matrix, instance }: IActionView = createView((
    prepared: IAutoMovieHumanPreparedSkin,
    current: IAutoMovieRenderModelInstance,
    choice: IAutoMovieHumanUnderwear,
  ) => {
    const { update, dispose } = prepareHumanUnderwearMount({
      ...prepared,
      owners: prepared.owners.map((owner: string): string =>
        owner.replace(/^hand/u, "wrist.arm").replace(/^finger/u, "root.finger"),
      ),
    }, current, choice);
    return {
      dispose,
      // The mount also draws a pose that it does not cover. No pose here may be one.
      update: (): void => {
        const report: ReturnType<typeof update> = update();
        assert.ok(report.success, describeHumanGarmentCoverage(report));
      },
    };
  }, "report-dressed");
  const model: THREE.Object3D = instance.model.object;
  const root: THREE.Object3D = model.parent!;
  try {
    assert.equal(matrix.instants![16]!.label, "seated-90-90 | body | front-right");
    assert.equal(matrix.instants![17]!.label, "hip-abduction | body | front");
    await matrix.seek(0);
    const shorts: THREE.Object3D | undefined = model.getObjectByName("underwear.boxerBriefs");
    assert.ok(shorts instanceof THREE.Mesh);
    const positions: THREE.BufferAttribute = shorts.geometry.getAttribute("position");
    assert.ok(positions.count > 0);
    // The outer thigh lies within 0.225 m of the axis while the hands
    // lie beyond 0.38 m. Neither joins nor clearance can span that gap.
    for (let i: number = 0; i < positions.count; ++i)
      assert.ok(Math.abs(positions.getZ(i)) < 0.25);
    const rest: Float32Array = new Float32Array(positions.array);
    // Hip flexion and abduction each carry the thigh panels to the new pose,
    // and coverage admits both before the figure shows.
    for (const time of [16, 17]) {
      const previous: Float32Array = new Float32Array(positions.array);
      await matrix.seek(time);
      assert.ok(root.visible && shorts.visible);
      assert.ok(previous.some((value: number, i: number): boolean => Math.abs(value - positions.array[i]!) > 0.01));
    }
    await matrix.seek(0);
    assert.deepEqual(positions.array, rest);
  } finally {
    matrix.dispose();
  }
  assert.equal(model.getObjectByName("underwear.boxerBriefs"), undefined);
  await assert.rejects(matrix.seek(0), /Disposed garment/u);
});

test("the report returns to the same portrait after a whole-body pose", async (): Promise<void> => {
  const { matrix, instance, seek }: IActionView = createView("report");
  try {
    const instants: readonly IAutoMovieCaptureInstant[] = matrix.instants!;
    assert.equal(instants.length, 35);
    assert.deepEqual(
      instants.slice(0, 10).map((row: IAutoMovieCaptureInstant): string => row.label),
      [
        "neutral | body | front",
        "arm-overhead-flexion | body | front-right",
        "arm-forward | body | front-right",
        "elbow-full-flexion | body | front-right",
        "spine-side-bend | body | front-right",
        "neutral | face | front",
        "happy | face | front",
        "angry | face | front",
        "sad | face | front",
        "surprised | face | front",
      ],
    );
    const poses: Set<string> = new Set();
    const expressions: Set<string> = new Set();
    for (const [index, instant] of instants.entries()) {
      assert.equal(instant.seconds, index);
      const { action } = matrix.frames[index]!;
      const { pose, expression } = action.sample;
      if (expression === null) poses.add(JSON.stringify(pose.joints));
      else expressions.add(JSON.stringify(expression));
    }
    assert.equal(poses.size, 17);
    assert.equal(expressions.size, 18);
    await seek("happy | face | front");
    const eye: THREE.Vector3 = matrix.camera.position.clone();
    await seek("neutral | body | front");
    assert.ok(matrix.camera.position.distanceTo(eye) > 0.01);
    const indexTip: THREE.Object3D = instance.model.bones.get("rightIndexDistal")!;
    await seek("fist | hand | right");
    const curled: THREE.Vector3 = indexTip.getWorldPosition(new THREE.Vector3());
    await seek("hand-spread | hand | right");
    assert.ok(curled.distanceTo(indexTip.getWorldPosition(new THREE.Vector3())) > 0.01);
    const jaw: THREE.Quaternion = instance.model.bones.get("jaw")!.quaternion;
    const closed: THREE.Quaternion = jaw.clone();
    await seek("open-jaw | face | front");
    assert.ok(closed.angleTo(jaw) > 0.01);
    const portrait: THREE.Matrix4 = matrix.camera.matrixWorld.clone();
    const projection: THREE.Matrix4 = matrix.camera.projectionMatrix.clone();
    await seek("right-wink-brow | face | front");
    assert.ok(closed.angleTo(jaw) < 1e-6);
    // Expression changes cannot reframe a comparison through the jaw.
    assert.ok(matrix.camera.matrixWorld.equals(portrait));
    assert.ok(matrix.camera.projectionMatrix.equals(projection));
    await seek("happy | face | front");
    assert.ok(matrix.camera.position.distanceTo(eye) < 1e-6);
  } finally {
    matrix.dispose();
  }
});

test("expression sweeps retain the original cameras and place partial channels", async (): Promise<void> => {
  const { matrix, instance, prepared, seek }: IActionView = createView("expression-matrix");
  try {
    const targetsAtFullWeight: Set<string> = new Set(AutoMovieGeometryArkitChannels);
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

test("neutral face views centre on the supplied ear midpoint at the original portrait distance", async () => {
  const { matrix, seek } = createView("expression-matrix", undefined, [21.55, 1563, 0]);
  try {
    for (const [view, x, z] of [
      ["front", 0, 0.52155],
      ["right", -0.5, 0.02155],
      ["left", 0.5, 0.02155],
    ] as const) {
      await seek(`neutral | face | ${view}`);
      const expected = new THREE.Vector3(x, 1.563, z);
      assert.ok(matrix.camera.position.distanceTo(expected) < 1e-10);
    }
  } finally {
    matrix.dispose();
  }
});

test("the blink views seek both lids independently of the previous frame", async (): Promise<void> => {
  const { matrix, instance }: IActionView = createView("blink-matrix");
  try {
    for (const phase of [4, 1, 3, 2, 0]) {
      await matrix.seek(phase * 5);
      const seen: Set<string> = new Set();
      instance.model.object.traverse((object: THREE.Object3D): void => {
        if (!(object instanceof THREE.Mesh)) return;
        for (const name of ["eyeBlinkLeft", "eyeBlinkRight"]) {
          const index: number | undefined = object.morphTargetDictionary?.[name];
          if (index === undefined) continue;
          seen.add(name);
          assert.ok(Math.abs(object.morphTargetInfluences![index]! - phase / 4) < 1e-6);
        }
      });
      assert.equal(seen.size, 2);
    }
  } finally {
    matrix.dispose();
  }
});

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
        const { near } = AutoMovieRenderInspectionCamera.readLens(camera);
        if (!(closest >= near - 1e-9)) cuts.push(label + " at " + closest);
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
