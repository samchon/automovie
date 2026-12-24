import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { createHumanCaptureTubeFigure } from "../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import { prepareHumanGarmentTube } from "../../internal/test/skin-rig/prepareHumanGarmentTube";
import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import { HUMAN_CAPTURE_REGIONS } from "./HUMAN_CAPTURE_REGIONS";
import { HUMAN_CAPTURE_SURVEYS } from "./HUMAN_CAPTURE_SURVEYS";
import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import type { IHumanCaptureGroup } from "./IHumanCaptureGroup";
import type { IHumanCaptureRegion } from "./IHumanCaptureRegion";
import type { IHumanCaptureSurveyScene } from "./IHumanCaptureSurveyScene";
import type { IHumanCaptureSurveyed } from "./IHumanCaptureSurveyed";
import { buildHumanCaptureSurvey } from "./buildHumanCaptureSurvey";
import { listHumanCaptureShots } from "./listHumanCaptureShots";
import { prepareHumanCapturePoses } from "./prepareHumanCapturePoses";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";
import { buildHumanUnderwearMatrix } from "./underwear/buildHumanUnderwearMatrix";
import { describeHumanGarmentCoverage } from "./underwear/describeHumanGarmentCoverage";
import { prepareHumanUnderwearMount } from "./underwear/prepareHumanUnderwearMount";

/** People of about 900, 1,700 and 2,100 mm. */
const SCALES: readonly number[] = [0.55, 1.04, 1.28];

function surveyedOf({ prepared, touch }: IHumanCaptureFigure): IHumanCaptureSurveyed {
  return { prepared, pose: prepareHumanCapturePoses(prepared, touch) };
}

interface IView {
  readonly matrix: IHumanCaptureSurveyScene;
  readonly figure: IHumanCaptureFigure;
  seek(label: string): Promise<void>;
}

/** Draw a listed survey of the tube, and seek its pictures by their names. */
function createView(name: keyof typeof HUMAN_CAPTURE_SURVEYS, targets?: readonly string[]): IView {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanSkinTube(false).skin, targets);
  const { list, fps = 1 }: { readonly fps?: number; readonly list: (person: IHumanCaptureSurveyed) => readonly IHumanCaptureGroup[] } =
    HUMAN_CAPTURE_SURVEYS[name];
  const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, listHumanCaptureShots(list(surveyedOf(figure))), { fps });
  return { matrix, figure, seek: (label) => matrix.seek(timeOf(matrix, label)) };
}

function timeOf({ instants }: IHumanCaptureActionScene, label: string): number {
  const found = instants!.find((instant) => instant.label === label);
  assert.ok(found, label);
  return found.seconds;
}

/** The weight that each drawn copy gives a shape. */
function weightsOf({ instance: { model } }: IHumanCaptureFigure, name: string): number[] {
  const found: number[] = [];
  model.object.traverse((object): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const index: number | undefined = (object as THREE.Mesh).morphTargetDictionary?.[name];
    if (index !== undefined) found.push((object as THREE.Mesh).morphTargetInfluences![index]!);
  });
  assert.ok(found.length > 0, name);
  return found;
}

test("a survey shows each asked pose, part and view once, under their names", (): void => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanSkinTube(false).skin);
  const { pose }: IHumanCaptureSurveyed = surveyedOf(figure);
  try {
    const bow = { name: "bow", stance: { spine: [1] } } as const;
    const group: IHumanCaptureGroup = { actions: [pose("neutral"), pose(bow)], of: ["body", "left-knee"], from: ["front", "back-left"] };
    const labels = (groups: readonly IHumanCaptureGroup[]): string[] => listHumanCaptureShots(groups).map(({ label }) => label);
    assert.deepEqual(labels([group, { actions: [pose("neutral")], of: ["body"], from: ["front"] }]), ["neutral", "bow"].flatMap((name) =>
      ["body", "left-knee"].flatMap((part) => ["front", "back-left"].map((view) => `${name} | ${part} | ${view}`))));
    // A clip keeps its camera while the actions follow each other.
    assert.deepEqual(labels([{ ...group, of: ["body"], clip: true }]), ["front", "back-left"].flatMap((view) =>
      ["neutral", "bow"].map((name) => `${name} | body | ${view}`)));
    assert.throws(() => pose("handstand"), /No pose is named handstand.*neutral/u);
    assert.throws(() => labels([{ ...group, of: ["tail"] }]), /No region is named tail.*left-knee/u);
    assert.throws(() => labels([{ ...group, from: ["front-inside"] }]), /inside/u);
    const { matrix }: IView = createView("report");
    assert.equal(new Set(matrix.instants!.map(({ label }) => label)).size, matrix.instants!.length);
    matrix.dispose();
  } finally {
    figure.dispose();
  }
});

test("each joint that a person can move is swept and seen from near on its own side", (): void => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanSkinTube(false).skin);
  try {
    const { skeleton } = figure.prepared;
    const groups: readonly IHumanCaptureGroup[] = HUMAN_CAPTURE_SURVEYS["body-closeups"].list(surveyedOf(figure));
    const missing: string[] = [];
    for (const { bone, constraint } of skeleton.bones) {
      if (constraint === null) continue;
      const steps: string[] = sweepHumanCaptureJoints({ bones: skeleton.bones.filter((one) => one.bone === bone) }).map(({ name }) => name);
      const shown: ReadonlySet<string> = new Set(groups.flatMap(({ actions, of: [region] }) => {
        const { bones = [], joints = [] } = region as IHumanCaptureRegion;
        return [...bones, ...joints].includes(bone) ? actions.map(({ name }) => name) : [];
      }));
      if (steps.length === 0 || steps.some((name) => !shown.has(name))) missing.push(bone);
    }
    assert.deepEqual(missing, []);
  } finally {
    figure.dispose();
  }
});

test("a region that the person lacks is told by its bone", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanSkinTube(false).skin);
  try {
    const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, listHumanCaptureShots([{
      actions: [surveyedOf(figure).pose("neutral")], of: [{ name: "tail", bones: ["tail" as "hips"], from: ["back"] }],
    }]));
    await assert.rejects(matrix.seek(0), /missing joint "tail"/u);
  } finally {
    figure.dispose();
  }
});

/** The share of each vertex that each bone moves, a helper counted for its bone. */
function sharesOf({ bodyMesh: { skin, positions }, skeleton }: IAutoMovieHumanPreparedSkin): ReadonlyMap<string, number>[] {
  assert.ok(skin);
  const stride: number = skin.influences ?? 4;
  const boneOf = (joint: string): string => {
    const helper = (skeleton.helpers ?? []).find(({ bone }) => bone === joint);
    return helper ? boneOf(helper.parent) : joint;
  };
  const names: readonly string[] = skin.joints.map(boneOf);
  return Array.from({ length: positions.length / 3 }, (_, vertex) => {
    const shares: Map<string, number> = new Map();
    for (let slot = vertex * stride; slot < (vertex + 1) * stride; ++slot) {
      const name: string = names[skin.boneIndices[slot]!]!;
      shares.set(name, (shares.get(name) ?? 0) + skin.weights[slot]!);
    }
    return shares;
  });
}

test("a picture holds the whole part that it names, on a child as on a giant", async (): Promise<void> => {
  const cut: string[] = [];
  for (const scale of SCALES) {
    const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanSkinTube(false, scale).skin);
    const { prepared, camera, instance }: IHumanCaptureFigure = figure;
    const { pose }: IHumanCaptureSurveyed = surveyedOf(figure);
    const shares: readonly ReadonlyMap<string, number>[] = sharesOf(prepared);
    const parents: ReadonlyMap<string, string | null> = new Map(prepared.skeleton.bones.map(({ bone, parent }) => [bone, parent]));
    /** Whether a vertex belongs to a region: a bone moves it most, or a joint folds it. */
    const holds = ({ bones = [], joints = [] }: IHumanCaptureRegion, vertex: number): boolean => {
      const own: ReadonlyMap<string, number> = shares[vertex]!;
      const most: number = Math.max(...own.values());
      return bones.some((bone) => own.get(bone) === most) ||
        joints.some((bone) => (own.get(bone) ?? 0) >= 0.25 && (own.get(parents.get(bone) ?? "") ?? 0) >= 0.25);
    };
    const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, listHumanCaptureShots([
      { actions: ["neutral", "arms-overhead", "deep-squat", "sprint", "seated"].map(pose), of: ["body"] },
      { actions: [pose("neutral")], of: HUMAN_CAPTURE_REGIONS },
      { actions: ["fist", "hand-spread"].map(pose), of: ["hand"] },
      { actions: [pose("elbow-full-flexion")], of: ["elbow"] },
      { actions: [pose("knee-full-flexion")], of: ["knee"] },
    ]));
    const point: THREE.Vector3 = new THREE.Vector3();
    try {
      for (const [index, { label, region }] of matrix.frames.entries()) {
        await matrix.seek(index);
        let [extent, nearest]: [number, number] = [0, Infinity];
        instance.model.parts.get("body")!.traverseVisible((mesh): void => {
          if (!(mesh instanceof THREE.Mesh)) return;
          const sources: Int32Array | undefined = mesh.geometry.userData.automovieSourceVertices;
          for (let i = 0; i < mesh.geometry.getAttribute("position").count; ++i) {
            mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
            nearest = Math.min(nearest, -point.z);
            if (typeof region !== "string" && !holds(region, sources?.[i] ?? i)) continue;
            point.applyMatrix4(camera.projectionMatrix);
            extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
          }
        });
        // A part without skin of its own on the tube, such as an eye, has no extent.
        if (extent >= 1) cut.push(`${scale}: ${label} reaches ${extent}`);
        if (nearest <= camera.near) cut.push(`${scale}: the lens of ${label} is inside the figure`);
      }
    } finally {
      matrix.dispose();
    }
  }
  assert.deepEqual(cut, []);
});

test("an expression leaves the portrait where it is", async (): Promise<void> => {
  const { matrix, figure: { camera, instance }, seek }: IView = createView("report");
  try {
    const jaw: THREE.Quaternion = instance.model.bones.get("jaw")!.quaternion;
    await seek("neutral | face | front");
    const closed: THREE.Quaternion = jaw.clone();
    await seek("open-jaw | face | front");
    assert.ok(closed.angleTo(jaw) > 0.01);
    const [place, lens]: [THREE.Matrix4, THREE.Matrix4] = [camera.matrixWorld.clone(), camera.projectionMatrix.clone()];
    await seek("sprint | body | front");
    assert.ok(!camera.projectionMatrix.equals(lens));
    await seek("right-wink-brow | face | front");
    assert.ok(closed.angleTo(jaw) < 1e-6);
    assert.ok(camera.matrixWorld.equals(place) && camera.projectionMatrix.equals(lens));
  } finally {
    matrix.dispose();
  }
});

test("each picture stands by itself, whatever was drawn before", async (): Promise<void> => {
  const { matrix, figure, seek }: IView = createView("expression-matrix", ["eyeBlinkLeft", "eyeBlinkRight", "mouthSmileRight", "happy"]);
  const { bones } = figure.instance.model;
  try {
    const [jaw, eye]: [THREE.Quaternion, THREE.Quaternion] = [bones.get("jaw")!.quaternion, bones.get("leftEye")!.quaternion];
    await seek("neutral | face | front");
    const [closed, ahead]: [THREE.Quaternion, THREE.Quaternion] = [jaw.clone(), eye.clone()];
    for (const share of [0.75, 0.25, 0.5]) {
      await seek(`blink ${share} | face | front`);
      for (const name of ["eyeBlinkLeft", "eyeBlinkRight"])
        for (const weight of weightsOf(figure, name)) assert.ok(Math.abs(weight - share) < 1e-6);
    }
    // The gaze, the lids and the smile hold together, and leave together.
    for (const active of [true, false]) {
      await seek(active ? "happy lookDown blink | face | right" : "neutral | body | front");
      assert.equal(eye.angleTo(ahead) > 1e-6, active);
      for (const name of ["eyeBlinkLeft", "mouthSmileRight", "happy"])
        for (const weight of weightsOf(figure, name)) assert.ok(Math.abs(weight - Number(active)) < 1e-6, name);
    }
    await seek("jawOpen 1 | face | front");
    const full: number = closed.angleTo(jaw);
    await seek("jawOpen 0.5 | body | front");
    assert.ok(full > 0 && Math.abs(2 * closed.angleTo(jaw) - full) < 1e-6);
    await seek("neutral | body | front");
    assert.ok(closed.angleTo(jaw) < 1e-6);
  } finally {
    matrix.dispose();
  }
});

test("the jaw reaches what it is asked, and the lips close apart from it", async (): Promise<void> => {
  const { matrix, figure, seek }: IView = createView("mouth-matrix", ["mouthClose"]);
  try {
    const jaw: THREE.Quaternion = figure.instance.model.bones.get("jaw")!.quaternion;
    await seek("opening 0 mm | mouth | front");
    const rest: THREE.Quaternion = jaw.clone();
    for (const [index, { action: { name, jaw: asked }, region, view }] of matrix.frames.entries()) {
      if (asked?.opening === undefined || region !== "mouth" || view.name !== "front") continue;
      await matrix.seek(index);
      const radius: THREE.Vector3 = new THREE.Vector3(figure.prepared.jaw.reach, 0, 0);
      const moved: THREE.Vector3 = radius.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), rest.angleTo(jaw));
      assert.ok(Math.abs(radius.distanceTo(moved) - asked.opening) < 0.001, name);
    }
    const openings: number[] = [];
    for (const [label, closure] of [
      ["jawOpen 0.5 mouthClose 0.5", 0.5], ["jawOpen 1 mouthClose 0.5", 0.5], ["jawOpen 1 mouthClose 1", 1], ["opening 0 mm", 0],
    ] as const) {
      await seek(`${label} | mouth | front`);
      openings.push(rest.angleTo(jaw));
      for (const weight of weightsOf(figure, "mouthClose")) assert.ok(Math.abs(weight - closure) < 1e-6, label);
    }
    assert.ok(openings[0]! > 0);
    assert.ok(Math.abs(2 * openings[0]! - openings[1]!) < 1e-6);
    assert.ok(Math.abs(openings[1]! - openings[2]!) < 1e-6);
    assert.ok(openings[3]! < 1e-6);
  } finally {
    matrix.dispose();
  }
});

test("both reaches speak the same line at 24 pictures per second without a cut", async (): Promise<void> => {
  const { matrix, figure: { instance: { model } } }: IView = createView("combined-matrix");
  const place = (bone: "rightHand" | "head" | "rightIndexDistal" | "chest"): THREE.Vector3 =>
    model.bones.get(bone)!.getWorldPosition(new THREE.Vector3());
  try {
    const spoken: THREE.Quaternion[] = [];
    for (const reach of ["arm-across-chest", "arm-overhead-abduction"]) {
      const rows = matrix.instants!.filter(({ label }) => label.startsWith(`${reach} phrase `) && label.endsWith(" | face | front"));
      assert.equal(rows.length, 48);
      for (const [frame, { seconds }] of rows.entries()) {
        assert.ok(Math.abs(seconds - rows[0]!.seconds - frame / 24) < 1e-12);
        await matrix.seek(seconds);
        const jaw: THREE.Quaternion = model.bones.get("jaw")!.quaternion;
        if (reach === "arm-across-chest") spoken.push(jaw.clone());
        else assert.ok(spoken[frame]!.angleTo(jaw) < 1e-6);
      }
      assert.equal(place("rightHand").y > place("head").y, reach === "arm-overhead-abduction");
      // The right side lies at -X, so a hand on the other side of the chest has passed its middle.
      if (reach === "arm-across-chest") assert.ok(place("rightIndexDistal").x > place("chest").x);
    }
    assert.ok(spoken.some((jaw) => jaw.angleTo(spoken[0]!) > 1e-6));
  } finally {
    matrix.dispose();
  }
});

test("each step of the sweep turns its bone by the angle in its name", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanSkinTube(false).skin);
  const { pose }: IHumanCaptureSurveyed = surveyedOf(figure);
  const turned = ["head", "jaw", "rightEye", "leftEye"] as const;
  const steps = sweepHumanCaptureJoints({ bones: figure.prepared.skeleton.bones.filter(({ bone }) => (turned as readonly string[]).includes(bone)) });
  const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, listHumanCaptureShots([
    { actions: [pose("neutral"), ...steps.map(pose)], of: ["face"], from: ["front"] },
  ]));
  try {
    await matrix.seek(0);
    const rest: ReadonlyMap<string, THREE.Quaternion> = new Map(turned.map((bone) => [bone, figure.instance.model.bones.get(bone)!.quaternion.clone()]));
    for (const [index, { name, joints: [joint] }] of steps.entries()) {
      await matrix.seek(index + 1);
      const { bone, flexion, abduction, twist } = joint!;
      const angle: number = Math.hypot(flexion ?? 0, abduction ?? 0, twist ?? 0);
      const now: THREE.Quaternion = figure.instance.model.bones.get(bone)!.quaternion;
      assert.ok(Math.abs(rest.get(bone)!.angleTo(now) - angle * Math.PI / 180) < 1e-6, name);
    }
  } finally {
    matrix.dispose();
  }
});

/** The poses of a garment test from the front, and the first ones from the back too. */
function garmentShots(figure: IHumanCaptureFigure, poses: readonly string[]): ReturnType<typeof listHumanCaptureShots> {
  const { pose }: IHumanCaptureSurveyed = surveyedOf(figure);
  return listHumanCaptureShots(["front", "back"].map((view) => ({ actions: poses.map(pose), of: ["body"], from: [view] })));
}

const SET: IAutoMovieHumanUnderwear = { top: "bra", bottom: "boxerBriefs", color: "#145c78" };

test("fitted layers follow posed knees once per pose and hide incomplete placements", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanSkinTube(false).skin);
  const { root }: IHumanCaptureFigure = figure;
  const knees: THREE.Vector3[] = [];
  let hideTop: boolean = false;
  let disposed: boolean = false;
  const shots: ReturnType<typeof garmentShots> = garmentShots(figure, ["neutral", "seated", "sprint"]);
  const matrix: IHumanCaptureActionScene = buildHumanUnderwearMatrix(figure, shots, (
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
  }, SET, { mannequin: true });
  const show = (label: string): Promise<void> => matrix.seek(timeOf(matrix, label));
  try {
    assert.equal(root.visible, false);
    for (const view of ["front", "back", "front"]) await show(`neutral | body | ${view}`);
    assert.equal(root.visible, true);
    assert.equal(knees.length, 1);
    await show("seated | body | front");
    await show("sprint | body | front");
    assert.ok(knees[0]!.distanceTo(knees[1]!) > 0.01);
    assert.ok(knees[1]!.distanceTo(knees[2]!) > 0.01);
    hideTop = true;
    await assert.rejects(show("seated | body | front"), /opaque garment surface underwear\.bra/u);
    assert.equal(root.visible, false);
    hideTop = false;
    await show("sprint | body | back");
    assert.equal(root.visible, true);
    assert.equal(knees.length, 5);
    assert.ok(knees[2]!.distanceTo(knees[4]!) < 1e-12);
  } finally {
    matrix.dispose();
  }
  assert.ok(disposed);
});

test("the sports set follows posed thighs and leaves the hands at waist level alone", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanGarmentTube());
  const { root, instance: { model: { object: model } } }: IHumanCaptureFigure = figure;
  const matrix: IHumanCaptureActionScene = buildHumanUnderwearMatrix(figure, garmentShots(figure, ["neutral", "seated", "hip-abduction"]), (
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
  }, SET, { mannequin: true });
  const show = (name: string): Promise<void> => matrix.seek(timeOf(matrix, `${name} | body | front`));
  try {
    await show("neutral");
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
    for (const name of ["seated", "hip-abduction"]) {
      const previous: Float32Array = new Float32Array(positions.array);
      await show(name);
      assert.ok(root.visible && shorts.visible);
      assert.ok(previous.some((value: number, i: number): boolean => Math.abs(value - positions.array[i]!) > 0.01));
    }
    await show("neutral");
    assert.deepEqual(positions.array, rest);
  } finally {
    matrix.dispose();
  }
  assert.equal(model.getObjectByName("underwear.boxerBriefs"), undefined);
  await assert.rejects(matrix.seek(0), /Disposed garment/u);
});
