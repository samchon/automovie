import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { beforeAll, test } from "vitest";

import { listLinkParents } from "../../internal/skin-rig/listLinkParents";
import { createHumanCaptureTubeFigure } from "../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import { bindHumanTube } from "../../internal/test/skin-rig/bindHumanTube";
import { AutoMovieHumanoidBoneParents } from "../../kinematics/skeleton/AutoMovieHumanoidBoneParents";
import type { IHumanMatrixStage } from "../IHumanMatrixStage";
import { createHumanMatrixStage } from "../createHumanMatrixStage";
import { HUMAN_CAPTURE_REGIONS } from "./HUMAN_CAPTURE_REGIONS";
import { HUMAN_CAPTURE_SURVEYS } from "./HUMAN_CAPTURE_SURVEYS";
import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import type { IHumanCaptureGroup } from "./IHumanCaptureGroup";
import type { IHumanCaptureRegion } from "./IHumanCaptureRegion";
import type { IHumanCaptureShot } from "./IHumanCaptureShot";
import type { IHumanCaptureSurveyScene } from "./IHumanCaptureSurveyScene";
import type { IHumanCaptureSurveyed } from "./IHumanCaptureSurveyed";
import { buildHumanCaptureSurvey } from "./buildHumanCaptureSurvey";
import { listHumanCaptureShots } from "./listHumanCaptureShots";
import { listHumanClinicalJoints } from "./listHumanClinicalJoints";
import type { IHumanCaptureStudio } from "./portrait/IHumanCaptureStudio";
import { prepareHumanPortraitStudio } from "./portrait/prepareHumanPortraitStudio";
import { prepareHumanCapturePoses } from "./prepareHumanCapturePoses";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";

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

/** Shared read-only prepared tube skin for unit-scale survey tests. */
let tubeSkin: IAutoMovieHumanPreparedSkin;
beforeAll((): void => {
  tubeSkin = bindHumanTube(false).skin;
});

/** Draw a listed survey of the tube, and seek its pictures by their names. */
function createView(name: keyof typeof HUMAN_CAPTURE_SURVEYS, targets?: readonly string[]): IView {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin, targets);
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
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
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

test("the sports set keeps the ten dressing cameras and shows both hips, armholes and the head turn", (): void => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  try {
    const person: IHumanCaptureSurveyed = surveyedOf(figure);
    const dressing = listHumanCaptureShots(HUMAN_CAPTURE_SURVEYS.underwear.list(person));
    const sports = listHumanCaptureShots(HUMAN_CAPTURE_SURVEYS.sports.list(person));
    assert.equal(dressing.length, 10);
    assert.deepEqual(sports.slice(0, 10), dressing);
    assert.deepEqual(sports.slice(10).map(({ label }) => label), [
      "neutral | body | left", "neutral | body | right",
      ...["seated", "sprint"].flatMap((action) => [
        `${action} | hip | front-right`, `${action} | hip | right`,
        `${action} | left-hip | front-left`, `${action} | left-hip | left`,
      ]),
      "sprint | axilla | front-right", "sprint | axilla | right",
      "sprint | left-axilla | front-left", "sprint | left-axilla | left",
      ...["neutral", "neck-rotation"].flatMap((action) =>
        ["front", "front-right", "front-left"].map((view) => `${action} | face | ${view}`)),
    ]);
  } finally {
    figure.dispose();
  }
});

test("each joint that a person can move is swept and seen from near on its own side", (): void => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  try {
    const swept: readonly string[] = sweepHumanCaptureJoints(figure.prepared.model.rig!).map(({ name }) => name);
    const groups: readonly IHumanCaptureGroup[] = HUMAN_CAPTURE_SURVEYS["body-closeups"].list(surveyedOf(figure));
    const missing: string[] = [];
    for (const { bone, axes } of listHumanClinicalJoints(figure.prepared.model.rig!)) {
      if (axes.length === 0) continue;
      const steps: string[] = swept.filter((name) => name.startsWith(`${bone}.`));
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
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  try {
    const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, listHumanCaptureShots([{
      actions: [surveyedOf(figure).pose("neutral")], of: [{ name: "tail", bones: ["tail" as "hips"], from: ["back"] }],
    }]));
    await assert.rejects(matrix.seek(0), /missing joint "tail"/u);
  } finally {
    figure.dispose();
  }
});

/** The share of each vertex that each bone moves, a link that only carries skin counted for its bone. */
function sharesOf({ bodyMesh: { skin, positions }, model }: IAutoMovieHumanPreparedSkin): ReadonlyMap<string, number>[] {
  assert.ok(skin);
  const stride: number = skin.influences ?? 4;
  const parents: ReadonlyMap<string, string | null> = listLinkParents(model.rig!.rig);
  const boneOf = (joint: string): string => joint in AutoMovieHumanoidBoneParents ? joint : boneOf(parents.get(joint)!);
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

for (const scale of SCALES)
  test(`a picture holds the whole part that it names, on a child as on a giant at scale ${scale}`, async (): Promise<void> => {
    const cut: string[] = [];
    const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(bindHumanTube(false, scale).skin);
    const { prepared, camera, instance }: IHumanCaptureFigure = figure;
    const { pose }: IHumanCaptureSurveyed = surveyedOf(figure);
    const shares: readonly ReadonlyMap<string, number>[] = sharesOf(prepared);
    const parents: ReadonlyMap<string, string | null> = listLinkParents(prepared.model.rig!.rig);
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
    assert.deepEqual(cut, []);
  });

test("a round fills its pictures with the figure at one scale, on a child as on a giant", async (): Promise<void> => {
  for (const scale of SCALES) {
    const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(bindHumanTube(false, scale).skin);
    const { camera, instance }: IHumanCaptureFigure = figure;
    const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(
      figure, listHumanCaptureShots(HUMAN_CAPTURE_SURVEYS.mannequin.list(surveyedOf(figure))),
    );
    const point: THREE.Vector3 = new THREE.Vector3();
    const fields: Set<number> = new Set();
    try {
      assert.equal(matrix.frames.length, 8);
      for (const [index, { label }] of matrix.frames.entries()) {
        await matrix.seek(index);
        fields.add(camera.fov);
        let extent: number = 0;
        instance.model.parts.get("body")!.traverseVisible((mesh): void => {
          if (!(mesh instanceof THREE.Mesh)) return;
          for (let i = 0; i < mesh.geometry.getAttribute("position").count; ++i) {
            mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).project(camera);
            extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
          }
        });
        // Four percent of the picture stay free on each side, and little more.
        assert.ok(extent <= 0.92 && extent > 0.85, `${scale}: ${label} reaches ${extent}`);
      }
      assert.equal(fields.size, 1);
    } finally {
      matrix.dispose();
    }
  }
});

test("a fixed-height portrait keeps the camera and lights when only shoulder span changes", async (): Promise<void> => {
  // Widths of the narrow and broad adults in PEOPLE, in metres.
  const portraits: number[][] = [];
  const projected: number[] = [];
  for (const span of [0.3623, 0.4315]) {
    const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
    const model: THREE.Object3D = figure.instance.model.object;
    const width: number = new THREE.Box3().setFromObject(figure.root).getSize(new THREE.Vector3()).x;
    model.scale.z = span / width;
    const studio: IHumanCaptureStudio = prepareHumanPortraitStudio(1755.8);
    const stage: IHumanMatrixStage = createHumanMatrixStage("study", model, { studio });
    const posed: IHumanCaptureSurveyed = surveyedOf(figure);
    const shots: IHumanCaptureShot[] = listHumanCaptureShots([{
      actions: [posed.pose("neutral")], of: ["body", "face"], from: ["front", "front-right", "right"],
    }]);
    let followed: number = 0;
    const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey({
      ...figure, ...stage, studio, follow(): void { ++followed; },
    }, shots);
    try {
      const portrait: number[] = [];
      for (const lamp of stage.scene.children)
        if (lamp instanceof THREE.DirectionalLight) portrait.push(
          ...lamp.position.toArray(), ...lamp.target.position.toArray(), lamp.intensity,
          lamp.shadow.camera.right, lamp.shadow.normalBias,
        );
      for (const [index, shot] of shots.entries()) {
        await matrix.seek(index / matrix.fps);
        const camera: THREE.PerspectiveCamera = stage.camera;
        portrait.push(...camera.matrixWorld.elements, ...camera.projectionMatrix.elements, camera.fov, camera.far);
        if (shot.region === "body" && shot.view.name === "front") {
          const bounds: THREE.Box3 = new THREE.Box3().setFromObject(stage.root);
          projected.push(bounds.max.clone().project(camera).x - bounds.min.clone().project(camera).x);
        }
      }
      assert.equal(followed, 1);
      portraits.push(portrait);
    } finally {
      matrix.dispose();
    }
  }
  assert.deepEqual(portraits[0], portraits[1]);
  assert.ok(projected[1]! > projected[0]! && projected[0]! > 0);
});

test("a clothed portrait names the face controls and keeps speech on its native clock", (): void => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  try {
    const studio: IHumanCaptureStudio = prepareHumanPortraitStudio(1680);
    const frames: readonly IHumanCaptureShot[] = studio.shots(surveyedOf(figure).pose);
    function find(label: string): IHumanCaptureShot {
      const shot: IHumanCaptureShot | undefined = frames.find((frame: IHumanCaptureShot): boolean => frame.label === label);
      assert.ok(shot, label);
      return shot;
    }
    const neutral: IHumanCaptureShot = find("neutral | face | front");
    assert.equal(neutral.action, find("neutral | upper | front-right").action);
    assert.equal(neutral.action, find("neutral | body | back").action);
    assert.notDeepEqual(find("head-turned-jaw-open | face | right").action.pose, neutral.action.pose);
    assert.deepEqual(find("return | face | front").action.pose, neutral.action.pose);
    assert.deepEqual(find("eyeBlinkLeft 0.5 | face | front").action.pose.values, [
      { coordinate: { of: "eyeBlinkLeft" }, value: 0.5 },
    ]);
    const first: IHumanCaptureShot = find("speech 0 | face | front");
    const last: IHumanCaptureShot = find("speech 47 | face | front");
    assert.equal((frames.indexOf(last) - frames.indexOf(first) + 1) / studio.fps, 2);
    assert.notDeepEqual(first.action.pose, last.action.pose);
  } finally {
    figure.dispose();
  }
});

test("an expression leaves the portrait where it is", async (): Promise<void> => {
  const { matrix, figure: { camera, instance }, seek }: IView = createView("report");
  try {
    const jaw: THREE.Quaternion = instance.model.bones.get("jaw")!.quaternion;
    await seek("neutral | face | front");
    const closed: THREE.Quaternion = jaw.clone();
    await seek("open-jaw | face | front");
    assert.ok(angleBetween(closed, jaw) > 0.01);
    const [place, lens]: [THREE.Matrix4, THREE.Matrix4] = [camera.matrixWorld.clone(), camera.projectionMatrix.clone()];
    await seek("sprint | body | front");
    assert.ok(!camera.projectionMatrix.equals(lens));
    await seek("right-wink-brow | face | front");
    assert.ok(angleBetween(closed, jaw) < 1e-6);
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
      assert.equal(angleBetween(eye, ahead) > 1e-6, active);
      for (const name of ["eyeBlinkLeft", "mouthSmileRight"])
        for (const weight of weightsOf(figure, name)) assert.ok(Math.abs(weight - Number(active)) < 1e-6, name);
    }
    // A shape that no channel of the face drives is shown alone.
    for (const [label, share] of [["happy", 1], ["neutral", 0]] as const) {
      await seek(`${label} | face | front`);
      for (const weight of weightsOf(figure, "happy")) assert.ok(Math.abs(weight - share) < 1e-6);
    }
    await seek("jawOpen 1 | face | front");
    const full: number = angleBetween(closed, jaw);
    await seek("jawOpen 0.5 | body | front");
    assert.ok(full > 0 && Math.abs(2 * angleBetween(closed, jaw) - full) < 1e-6);
    await seek("neutral | body | front");
    assert.ok(angleBetween(closed, jaw) < 1e-6);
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
      const moved: THREE.Vector3 = radius.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), angleBetween(rest, jaw));
      assert.ok(Math.abs(radius.distanceTo(moved) - asked.opening) < 0.001, name);
    }
    const openings: number[] = [];
    for (const [label, closure] of [
      ["jawOpen 0.5 mouthClose 0.5", 0.5], ["jawOpen 1 mouthClose 0.5", 0.5], ["jawOpen 1 mouthClose 1", 1], ["opening 0 mm", 0],
    ] as const) {
      await seek(`${label} | mouth | front`);
      openings.push(angleBetween(rest, jaw));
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
        else assert.ok(angleBetween(spoken[frame]!, jaw) < 1e-6);
      }
      assert.equal(place("rightHand").y > place("head").y, reach === "arm-overhead-abduction");
      // The right side lies at -X, so a hand on the other side of the chest has passed its middle.
      if (reach === "arm-across-chest") assert.ok(place("rightIndexDistal").x > place("chest").x);
    }
    assert.ok(spoken.some((jaw) => angleBetween(jaw, spoken[0]!) > 1e-6));
  } finally {
    matrix.dispose();
  }
});

test("each step of the sweep turns its bone by the angle in its name", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  const { pose }: IHumanCaptureSurveyed = surveyedOf(figure);
  const turned = ["head", "jaw", "rightEye", "leftEye"] as const;
  const steps = sweepHumanCaptureJoints(figure.prepared.model.rig!)
    .filter(({ values }) => (turned as readonly string[]).includes(values[0]!.coordinate.of));
  const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, listHumanCaptureShots([
    { actions: [pose("neutral"), ...steps.map(pose)], of: ["face"], from: ["front"] },
  ]));
  try {
    await matrix.seek(0);
    const rest: ReadonlyMap<string, THREE.Quaternion> = new Map(turned.map((bone) => [bone, figure.instance.model.bones.get(bone)!.quaternion.clone()]));
    for (const [index, { name, values }] of steps.entries()) {
      await matrix.seek(index + 1);
      const bone: string = values[0]!.coordinate.of;
      const angle: number = Math.sqrt(values.reduce((sum, { value }) => sum + value * value, 0));
      const now: THREE.Quaternion = figure.instance.model.bones.get(bone)!.quaternion;
      assert.ok(Math.abs(angleBetween(rest.get(bone)!, now) - angle * Math.PI / 180) < 1e-6, name);
    }
  } finally {
    matrix.dispose();
  }
});


/** Unsigned rotation between the two orientations of a bone, in radians. */
function angleBetween(a: THREE.Quaternion, b: THREE.Quaternion): number {
  return 2 * AutoMovieGeometryMath.acos(Math.min(1, Math.abs(a.dot(b))));
}
