import { nclose, nrows } from "@automovie/config";
import {
  AutoMovieGeometryMeshBuildingOperations,
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_FACE_BASE_NAMES } from "../face-channels/HUMAN_FACE_BASE_NAMES";
import { HUMAN_FACE_STAND_INS } from "../face-channels/HUMAN_FACE_STAND_INS";
import { poseFaceMark } from "../test/polygon/poseFaceMark";
import type { IFaceColumn } from "./IFaceColumn";
import type { IFaceFrame } from "./IFaceFrame";
import { bandMesh } from "./bandMesh";
import { figureFace } from "./figureFace";
import { listLidKeys } from "./listLidKeys";

/** What the rig of a person states: weights of the face by channel, turns of the eyes in degrees. */
type Pose = Readonly<Record<string, number>>;

/** Heads of two shapes: a broad block, and a narrow one whose front is a ridge as on a facetted head. */
const BLOCK: IAutoMovieMesh = hull([-0.08, 0.08].flatMap((x) => [0, 0.22].flatMap((y) => [-0.1, 0.1].map((z) => [x, y, z]))));
const RIDGE: IAutoMovieMesh = hull([0, 0.24].flatMap((y) => [[-0.07, y, -0.09], [0.07, y, -0.09], [-0.07, y, 0.06], [0.07, y, 0.06], [0, y, 0.09]]));
const EYES: IFaceFrame["eyes"] = { left: { x: 0.032, y: 0.13, z: 0.07 }, right: { x: -0.032, y: 0.13, z: 0.07 } };
const HEADS = [["block", BLOCK, 0.22, () => 0.1], ["ridge", RIDGE, 0.24, ridge]] as const;

/** Depth of the front of the ridged head. */
function ridge(x: number): number {
  return 0.09 - (0.03 / 0.07) * Math.abs(x);
}

function hull(points: readonly (readonly number[])[]): IAutoMovieMesh {
  return AutoMovieGeometryMeshBuildingOperations.buildConvexHull(points.map(([x, y, z]) => ({ x: x!, y: y!, z: z! })));
}

function meshOf(face: ReturnType<typeof figureFace>, id: string): IAutoMovieMesh {
  const part: IAutoMovieModelPart | undefined = face.parts.find((one) => one.id === `face.${id}`);
  assert.ok(part?.geometry.type === "mesh", id);
  return part.geometry.mesh;
}

function span(points: readonly IAutoMovieVector3[], axis: "x" | "y" | "z"): { least: number; most: number; middle: number; size: number } {
  const values: number[] = points.map((point) => point[axis]);
  const [least, most] = [Math.min(...values), Math.max(...values)];
  return { least, most, middle: (least + most) / 2, size: most - least };
}

/** Height of the mouth at its middle. */
function gap(mesh: IAutoMovieMesh, pose: Pose = {}): number {
  return span(poseFaceMark(mesh, pose).filter(({ x }) => Math.abs(x) < 1e-6), "y").size;
}

describe("figureFace", (): void => {
  test.each([16, 32])("Prepare lid rotations per shaft and share driver independent facial columns at %i stations", (n) => {
    for (const side of ["Left", "Right"] as const) {
      let reads = 0;
      const columns = (height: number): IFaceColumn[] => Array.from({ length: n }, (_, j): IFaceColumn => ({
        get low(): readonly [number, number] {
          ++reads;
          return [j / 1000, -height];
        },
        high: [j / 1000, height],
      }));
      const rest = columns(0.002);
      const shut = columns(0.0001);
      const keys = [...listLidKeys(side, shut, columns(0.004))];
      keys.push({ ...keys[0]!, name: "lifted", ahead: 0.001 });
      const mesh = bandMesh(rest, 0.003, 0.0005, keys);
      const work = reads;
      const expected = keys.map((key) => bandMesh(rest, 0.003, 0.0005, [key]).targets![0]!);
      assert.deepEqual(mesh.targets, expected);
      for (let i = 0; i < keys.length; ++i) {
        const target: IAutoMovieMeshMorphTarget = mesh.targets![i]!;
        assert.deepEqual(target.weight!.factors, keys[i]!.factors);
        assert.equal(target.name, keys[i]!.name);
      }
      const first = mesh.targets![0]!.positions;
      const second = mesh.targets![1]!.positions;
      const original = second[0]!;
      assert.deepEqual(first, second);
      assert.notEqual(first, second);
      assert.ok(Array.isArray(first));
      first[0] = original + 1;
      assert.equal(second[0], original);
      assert.notDeepEqual(second, mesh.targets!.at(-1)!.positions);
      // Three unique column arrays. The extra depth changes only Z.
      assert.ok(work <= 3 * n, JSON.stringify({ n, work }));
    }
  });

  test("draws a neutral face on the front of any head, the left of the person at +X", (): void => {
    for (const [name, head, , front] of HEADS) {
      /** Heights over the head of the face of a mark, whose points come before those of its back. */
      const over = (points: readonly IAutoMovieVector3[]): number[] =>
        points.slice(0, points.length / 2).map(({ x, z }) => z - front(x));
      const face = figureFace(head, EYES);
      assert.deepEqual(face.parts.map(({ id }) => id), [
        "face.eye.left", "face.pupil.left", "face.brow.left", "face.eye.right", "face.pupil.right", "face.brow.right", "face.nose", "face.mouth",
      ]);
      const materials: Set<string> = new Set(face.materials.map(({ id }) => id));
      assert.ok(face.parts.every(({ attachedBone, material }) => attachedBone === "head" && materials.has(material!)));
      assert.deepEqual(face.fits, [{ parts: ["head", ...face.parts.map(({ id }) => id)] }]);
      for (const side of ["left", "right"] as const) {
        const [eye, pupil, brow] = ["eye", "pupil", "brow"].map((mark) => poseFaceMark(meshOf(face, `${mark}.${side}`)));
        assert.ok(nclose(span(eye!, "x").middle, EYES[side].x, 1e-3) && nclose(span(eye!, "y").middle, EYES[side].y, 1e-9), `${name} ${side}`);
        assert.ok(span(brow!, "y").least > span(eye!, "y").most, `${name}: the brow rests over the eye`);
        assert.ok(Math.min(...over(eye!)) > 0, `${name}: the eye shows in front of the head`);
        assert.ok(Math.min(...over(pupil!)) > Math.max(...over(eye!)), `${name}: the pupil shows in front of the eye`);
        assert.ok(span(pupil!, "x").size < span(eye!, "x").size && span(pupil!, "y").size < span(eye!, "y").size);
      }
      const [nose, mouth] = ["nose", "mouth"].map((mark) => span(poseFaceMark(meshOf(face, mark)), "y").middle);
      assert.ok(EYES.left.y > nose! && nose! > mouth!, `${name}: eyes, nose and mouth from top to bottom`);
    }
  });

  test("keeps every mark a closed solid whose corners stay apart in every act of the face", (): void => {
    const face = figureFace(BLOCK, EYES);
    const acts: readonly Pose[] = [
      {}, { eyeBlinkLeft: 1, eyeBlinkRight: 1 }, { eyeSquintLeft: 1, cheekSquintLeft: 1, eyeDroopLeft: 1, eyeWideLeft: 1 },
      { jawOpen: 1, mouthSmileLeft: 1, mouthFrownRight: 1 }, { browDownLeft: 1, browOuterUpRight: 1, browInnerUp: 1 },
      { mouthPressLeft: 1, mouthPressRight: 1, mouthStretchLeft: 1, jawLeft: 1 },
    ];
    for (const { id, geometry } of face.parts) {
      assert.ok(geometry.type === "mesh");
      for (const act of acts) {
        const points = poseFaceMark(geometry.mesh, act);
        const { watertight, degenerate, volume } = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology({
          positions: points.flatMap(({ x, y, z }) => [x, y, z]), indices: geometry.mesh.indices, normals: null, uvs: null, skin: null,
        });
        assert.ok(watertight && degenerate === 0 && volume > 0, `${id} in ${JSON.stringify(act)}: ${watertight} ${degenerate} ${volume}`);
      }
    }
  });

  test("closes the eye by a blink, narrows it by each other act of the lids and never turns it over", (): void => {
    const face = figureFace(BLOCK, EYES);
    for (const side of ["left", "right"] as const) {
      const named: string = side === "left" ? "Left" : "Right";
      for (const mark of ["eye", "pupil"]) {
        const mesh: IAutoMovieMesh = meshOf(face, `${mark}.${side}`);
        const open: number = span(poseFaceMark(mesh), "y").size;
        const share = (pose: Pose): number => span(poseFaceMark(mesh, pose), "y").size / open;
        for (const [channel, left] of [["eyeBlink", 0.025], ["eyeSquint", 0.36625], ["eyeDroop", 0.415], ["cheekSquint", 0.5125], ["eyeWide", 1.3]] as const)
          assert.ok(nclose(share({ [`${channel}${named}`]: 1 }), left, 1e-6), `${mark} ${channel}: ${share({ [`${channel}${named}`]: 1 })}`);
        // Together the lids leave the product of what each leaves, and a blink ends a stare.
        const all: Pose = { [`eyeSquint${named}`]: 1, [`eyeDroop${named}`]: 1, [`cheekSquint${named}`]: 1 };
        assert.ok(nclose(share(all), 0.025 + 0.975 * 0.35 * 0.4 * 0.5, 1e-6));
        assert.ok(nclose(share({ ...all, [`eyeBlink${named}`]: 1, [`eyeWide${named}`]: 1 }), 0.025, 1e-6));
        // The lids of the other side move nothing here.
        assert.equal(share({ [`eyeBlink${side === "left" ? "Right" : "Left"}`]: 1 }), 1);
      }
    }
  });

  test("keeps a raised lid below the resting brow", (): void => {
    for (const [name, head] of HEADS) {
      const face = figureFace(head, EYES);
      const [eye, brow] = ["eye", "brow"].map((mark) => poseFaceMark(meshOf(face, `${mark}.left`), { eyeWideLeft: 1 }));
      assert.ok(span(eye!, "y").most < span(brow!, "y").least, name);
    }
  });

  test("turns the pupil with its eye as a ball is seen to turn, and less under lowered lids", (): void => {
    const face = figureFace(BLOCK, EYES);
    const mesh: IAutoMovieMesh = meshOf(face, "pupil.right");
    const way = (pose: Pose, axis: "x" | "y"): number => span(poseFaceMark(mesh, pose), axis).middle - span(poseFaceMark(mesh), axis).middle;
    const [aside, up] = [0.085 * 0.16, 0.055 * 0.22];
    for (const angle of [-45, -20, 15, 30]) {
      const sine: number = Math.sin((angle * Math.PI) / 180);
      assert.ok(nclose(way({ "rightEye.twist": angle }, "x"), sine * aside, 2e-4), `${angle} aside`);
      assert.ok(nclose(way({ "rightEye.flexion": angle }, "y"), -sine * up, 2e-4), `${angle} down`);
    }
    assert.ok(nclose(way({ "rightEye.twist": 60 }, "x"), way({ "rightEye.twist": 45 }, "x"), 1e-12), "it stays on the white");
    assert.ok(nclose(way({ "rightEye.flexion": -30, eyeSquintRight: 1 }, "y"), 0.35 * way({ "rightEye.flexion": -30 }, "y"), 1e-9));
    assert.deepEqual([way({ "leftEye.twist": 30 }, "x"), way({ eyeLookOutRight: 1 }, "x")], [0, 0]);
  });

  test("turns the pupils by the weights of the face where the eyes were not measured", (): void => {
    const face = figureFace(BLOCK, null);
    const way = (side: string, pose: Pose, axis: "x" | "y"): number => {
      const mesh: IAutoMovieMesh = meshOf(face, `pupil.${side}`);
      return Math.sign(Math.round(1e6 * (span(poseFaceMark(mesh, pose), axis).middle - span(poseFaceMark(mesh), axis).middle)));
    };
    assert.deepEqual([way("left", { eyeLookOutLeft: 1 }, "x"), way("left", { eyeLookInLeft: 1 }, "x")], [1, -1]);
    assert.deepEqual([way("right", { eyeLookOutRight: 1 }, "x"), way("right", { eyeLookInRight: 1 }, "x")], [-1, 1]);
    assert.deepEqual([way("left", { eyeLookUpLeft: 1 }, "y"), way("left", { eyeLookDownLeft: 1 }, "y")], [1, -1]);
    assert.ok(span(poseFaceMark(meshOf(face, "eye.left")), "x").middle > 0);
  });

  test("moves each end of a brow by itself, and both sides raised do not add up", (): void => {
    const face = figureFace(BLOCK, EYES);
    const lift = 0.036 * 0.22;
    for (const [side, named, out] of [["left", "Left", 1], ["right", "Right", -1]] as const) {
      const mesh: IAutoMovieMesh = meshOf(face, `brow.${side}`);
      /** Rise of the inner and of the outer end. */
      const ends = (pose: Pose): number[] => {
        const [rest, moved] = [poseFaceMark(mesh), poseFaceMark(mesh, pose)];
        const order: number[] = rest.map((_, i) => i).sort((a, b) => out * (rest[a]!.x - rest[b]!.x));
        const rise = (those: number[]): number => those.reduce((sum, i) => sum + moved[i]!.y - rest[i]!.y, 0) / those.length;
        return [rise(order.slice(0, 10)), rise(order.slice(-10))];
      };
      for (const pose of [{ browInnerUp: 1 }, { [`browInnerUp${named}`]: 1 }, { browInnerUp: 1, [`browInnerUp${named}`]: 1 }])
        assert.ok(nrows([ends(pose)], [[lift, 0]], 1e-3), JSON.stringify(pose));
      assert.ok(nrows([ends({ [`browOuterUp${named}`]: 1 })], [[0, lift]], 1e-3));
      assert.ok(nrows([ends({ [`browDown${named}`]: 1 })], [[-0.12 * 0.22, 0.025 * 0.22]], 1e-3));
    }
  });

  test("keeps the line of the lips as the mouth parts, and closes it whatever the jaw does", (): void => {
    for (const [name, head, height] of HEADS) {
      const mouth: IAutoMovieMesh = meshOf(figureFace(head, EYES), "mouth");
      const line: number = 0.03 * height;
      assert.ok(nclose(gap(mouth), line, 1e-9), name);
      for (const share of [0.01, 0.4, 1])
        assert.ok(nclose(gap(mouth, { jawOpen: share }), line + share * 0.22 * height, 1e-9), `${name} ${share}`);
      assert.ok(nclose(gap(mouth, { jawOpen: 1, mouthClose: 0.5 }), line + 0.11 * height, 1e-9));
      for (const parted of ["jawOpen", "mouthLowerDownLeft", "mouthUpperUpRight"])
        assert.ok(nclose(gap(mouth, { [parted]: 1, mouthClose: 1 }), line, 1e-9), `${name} ${parted}`);
      const lips: Pose = { mouthLowerDownLeft: 1, mouthLowerDownRight: 1, mouthUpperUpLeft: 1, mouthUpperUpRight: 1 };
      assert.ok(nclose(gap(mouth, lips), line + 0.09 * height, 1e-9));
      assert.ok(nclose(gap(mouth, { mouthPressLeft: 1, mouthPressRight: 1 }), (line * 8) / 15, 1e-9));
    }
  });

  test("moves the corners of the mouth by their own side, and a full smile stays below near eyes", (): void => {
    const near: IFaceFrame["eyes"] = { left: { x: 0.036, y: 0.105, z: 0.07 }, right: { x: -0.036, y: 0.105, z: 0.07 } };
    const face = figureFace(BLOCK, near);
    const mouth: IAutoMovieMesh = meshOf(face, "mouth");
    const rest: IAutoMovieVector3[] = poseFaceMark(mouth);
    const corner = (pose: Pose, way: 1 | -1): IAutoMovieVector3 => {
      const at: number = rest.reduce((best, { x }, i) => way * x > way * rest[best]!.x ? i : best, 0);
      const moved: IAutoMovieVector3 = poseFaceMark(mouth, pose)[at]!;
      return { x: moved.x - rest[at]!.x, y: moved.y - rest[at]!.y, z: 0 };
    };
    assert.ok(corner({ mouthSmileLeft: 1 }, 1).y > 0 && corner({ mouthSmileLeft: 1 }, 1).x > 0);
    assert.deepEqual(corner({ mouthSmileLeft: 1 }, -1), { x: 0, y: 0, z: 0 });
    assert.ok(corner({ mouthFrownRight: 1 }, -1).y < 0 && corner({ mouthStretchRight: 1 }, -1).x < 0);
    assert.ok(nclose(corner({ jawLeft: 1 }, 1).x, 0.069 * 0.16, 1e-9) && nclose(corner({ jawRight: 1 }, 1).x, -0.069 * 0.16, 1e-9));
    assert.ok(nclose(span(poseFaceMark(mouth, { jawForward: 1 }), "z").most - span(rest, "z").most, 0.041 * 0.2, 1e-9));
    const smiling: Pose = { mouthSmileLeft: 1, mouthSmileRight: 1 };
    const top: number = span(poseFaceMark(mouth, smiling), "y").most;
    assert.ok(top < span(poseFaceMark(meshOf(face, "eye.left")), "y").least, `${top}`);
    assert.ok(top > span(rest, "y").most, "the corners still rise");
  });

  test("keeps the marks in sight over the ridge of a head while they move", (): void => {
    const face = figureFace(RIDGE, EYES);
    const acts: readonly Pose[] = [
      {}, { "leftEye.twist": 45, "leftEye.flexion": -45 }, { "leftEye.twist": -45, "leftEye.flexion": 45 }, { eyeWideLeft: 1 },
      { mouthSmileLeft: 1, mouthSmileRight: 1, jawOpen: 1 }, { jawLeft: 1, jawOpen: 0.5 }, { browDownLeft: 1 },
    ];
    for (const id of ["eye.left", "pupil.left", "brow.left", "mouth"])
      for (const act of acts) {
        const points = poseFaceMark(meshOf(face, id), act);
        for (const { x, z } of points.slice(0, points.length / 2))
          assert.ok(z > ridge(x), `${id} in ${JSON.stringify(act)}: ${z - ridge(x)}`);
      }
  });

  test("follows only what the rig of a person has", (): void => {
    const channels: ReadonlySet<string> = new Set([...HUMAN_FACE_BASE_NAMES, ...Object.keys(HUMAN_FACE_STAND_INS)]);
    for (const eyes of [EYES, null])
      for (const { geometry } of figureFace(BLOCK, eyes).parts) {
        assert.ok(geometry.type === "mesh");
        const names: string[] = (geometry.mesh.targets ?? []).map(({ name }) => name);
        assert.equal(new Set(names).size, names.length);
        for (const { weight } of geometry.mesh.targets ?? [])
          for (const { coordinate } of weight!.factors)
            assert.ok("axis" in coordinate
              ? eyes !== null && ["leftEye", "rightEye"].includes(coordinate.of) && ["twist", "flexion"].includes(coordinate.axis!)
              : channels.has(coordinate.of) && (eyes === null || !coordinate.of.startsWith("eyeLook")), JSON.stringify(coordinate));
      }
  });
});
