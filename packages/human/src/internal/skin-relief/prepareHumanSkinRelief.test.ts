import { nclose } from "@automovie/config";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_WRINKLE_ZONE } from "./HUMAN_WRINKLE_ZONE";
import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import type { IHumanWrinkleCurve } from "./IHumanWrinkleCurve";
import { layHumanWrinkleCurves } from "./layHumanWrinkleCurves";
import { locateHumanFaceLandmarks } from "./locateHumanFaceLandmarks";
import { prepareHumanSkinRelief } from "./prepareHumanSkinRelief";
import { prepareHumanWrinkles } from "./prepareHumanWrinkles";
import { sampleHumanPores } from "./sampleHumanPores";

/** UMA's own head landmarks, taken as already unwrapped. */
const FACE: IHumanFaceLandmarks = {
  axis: 0, radius: 0.09, eye: [35, 1857], eyeOuter: [50, 1857], eyeRadius: [16, 7],
  browPeak: [33, 1873], noseRoot: [0, 1859], noseWing: [17, 1813], mouthCorner: [25, 1777],
  chin: [0, 1748], foreheadTop: 1920, noseBase: 1806, upperLipBorder: 1788,
  lowerLipBorder: 1765, mouthLine: 1776, menton: 1735,
};

function zone(curves: readonly IHumanWrinkleCurve[], name: keyof typeof HUMAN_WRINKLE_ZONE): IHumanWrinkleCurve[] {
  return curves.filter((c: IHumanWrinkleCurve): boolean => c.zone === HUMAN_WRINKLE_ZONE[name]);
}

/** Mean place of a curve along one axis. */
function middle(c: IHumanWrinkleCurve, axis: 0 | 1): number {
  let sum: number = 0;
  for (let i: number = axis; i < c.points.length; i += 2) sum += c.points[i]!;
  return (2 * sum) / c.points.length;
}

test("every seed lays UMA's counts and ranges on both sides of the face", (): void => {
  for (const seed of [0, 7, 4294967295]) {
    const curves: IHumanWrinkleCurve[] = layHumanWrinkleCurves(FACE, seed);
    assert.equal(zone(curves, "glabella").length, 8);
    assert.equal(zone(curves, "noseRoot").length, 3);
    assert.equal(zone(curves, "bunnyLines").length, 8);
    for (const [right, left] of [
      ["crowsFeetRight", "crowsFeetLeft"],
      ["nasolabialRight", "nasolabialLeft"],
      ["mouthCornerRight", "mouthCornerLeft"],
    ] as const) {
      for (const c of zone(curves, right)) assert.ok(middle(c, 0) > 0, right);
      for (const c of zone(curves, left)) assert.ok(middle(c, 0) < 0, left);
    }
    // Seven main lines, nine fine ones and three lid folds, plus branches.
    for (const side of ["crowsFeetRight", "crowsFeetLeft"] as const) {
      const count: number = zone(curves, side).length;
      assert.ok(count >= 19 && count <= 26, String(count));
    }
    assert.ok(Math.max(...zone(curves, "foreheadRight").map((c: IHumanWrinkleCurve): number => c.depth)) <= 0.95);
    assert.ok(curves.every((c: IHumanWrinkleCurve): boolean => c.depth > 0 && c.depth <= 1.7));
    // The cheek rolls over its fold on the side away from the midline.
    for (const [name, side] of [["nasolabialRight", 1], ["nasolabialLeft", -1]] as const) {
      const fold: IHumanWrinkleCurve = zone(curves, name).find((c: IHumanWrinkleCurve): boolean => c.bulge > 0)!;
      const n: number = fold.points.length;
      const down: number = fold.points[n - 1]! - fold.points[1]!;
      assert.ok(down < 0);
      // Left of a downward line points to positive x.
      assert.equal(fold.bulgeSide, side);
    }
  }
  assert.deepEqual(layHumanWrinkleCurves(FACE, 7), layHumanWrinkleCurves(FACE, 7));
  assert.notDeepEqual(layHumanWrinkleCurves(FACE, 7), layHumanWrinkleCurves(FACE, 8));
});

test("a deep line is a valley beside raised shoulders, inside its zone only", (): void => {
  const height: ReturnType<typeof prepareHumanWrinkles> = prepareHumanWrinkles(FACE, 3);
  const line: IHumanWrinkleCurve = layHumanWrinkleCurves(FACE, 3)
    .filter((c: IHumanWrinkleCurve): boolean => c.zone === HUMAN_WRINKLE_ZONE.glabella)
    .sort((a: IHumanWrinkleCurve, b: IHumanWrinkleCurve): number => b.depth - a.depth)[0]!;
  const i: number = 2 * Math.floor(line.along.length / 2);
  const x: number = line.points[i]!;
  const y: number = line.points[i + 1]!;
  const valley: number = height(x, y, 1);
  assert.ok(valley < -0.3 && valley > -2, String(valley));
  const outward: number = Math.sign(x);
  assert.ok(height(x - outward * 3 * line.width, y, 1) > 0);
  // Skin that faces backward and places off the face stay flat.
  assert.equal(height(x, y, -0.25), 0);
  assert.equal(height(x, 1600, 1), 0);
  assert.equal(height(500, y, 1), 0);
  // A step of one micrometre never jumps, so the field has no cut.
  let jump: number = 0;
  for (let k: number = -60000; k < 60000; k += 37)
    jump = Math.max(jump, Math.abs(height(k / 1000 + 0.001, 1880, 1) - height(k / 1000, 1880, 1)));
  assert.ok(jump < 0.01, String(jump));
});

test("a plane cuts pores at the measured density, area and depth", (): void => {
  const edge: number = 200;
  const step: number = 0.1;
  let inside: number = 0;
  let deepest: number = 0;
  const count: number = Math.round(edge / step);
  for (let i: number = 0; i < count; ++i)
    for (let j: number = 0; j < count; ++j) {
      const h: number = sampleHumanPores((i * step) / 1000, 0.0123, (j * step) / 1000, 11);
      assert.ok(h <= 0);
      if (h < 0) ++inside;
      deepest = Math.min(deepest, h);
    }
  // Coverage is 10.99 pores per square centimetre of 0.1186 mm2 each. About
  // 4400 pores of unequal section vary it by under two percent, and two
  // overlapping spheres are counted once.
  const covered: number = inside / (count * count);
  assert.ok(Math.abs(covered / (0.1099 * 0.1186) - 1) < 0.06, String(covered));
  assert.ok(deepest >= -0.0249 && deepest < -0.02, String(deepest));
});

test("young skin keeps faint lines and the vermilion has no pores", (): void => {
  const young: ReturnType<typeof prepareHumanSkinRelief> = prepareHumanSkinRelief(FACE, 0, 3, 1);
  const old: ReturnType<typeof prepareHumanSkinRelief> = prepareHumanSkinRelief(FACE, 1, 3, 1);
  const wrinkles: ReturnType<typeof prepareHumanWrinkles> = prepareHumanWrinkles(FACE, 3);
  let compared: number = 0;
  let deepest: number = 0;
  for (let up: number = 1740; up < 1920; up += 1.3)
    for (let across: number = -40; across < 40; across += 1.7) {
      const angle: number = across / 1000 / FACE.radius;
      const x: number = FACE.radius * Math.cos(angle);
      const z: number = FACE.radius * Math.sin(angle);
      const line: number = wrinkles(across, up, 1) / 1000;
      assert.ok(nclose(old(x, up / 1000, z, 1, 1), line, 1e-9));
      assert.ok(nclose(young(x, up / 1000, z, 1, 1), (line * 0.1) / 1.7, 1e-9));
      deepest = Math.min(deepest, young(x, up / 1000, z, 1, 1));
      ++compared;
    }
  assert.ok(compared > 6000 && deepest > -0.0002 && deepest < 0);
  assert.throws((): unknown => prepareHumanSkinRelief(FACE, 1.01, 0, 1), RangeError);
});

test("pores keep their depth when the material softens the lines", (): void => {
  const full: ReturnType<typeof prepareHumanSkinRelief> = prepareHumanSkinRelief(FACE, 0, 3, 1);
  const soft: ReturnType<typeof prepareHumanSkinRelief> = prepareHumanSkinRelief(FACE, 0, 3, 0.42);
  const [none, twice]: ReturnType<typeof prepareHumanSkinRelief>[] =
    [0, 2].map((share: number): ReturnType<typeof prepareHumanSkinRelief> => prepareHumanSkinRelief(FACE, 0, 3, 1, share));
  let pores: number = 0;
  for (let up: number = 1780; up < 1840; up += 0.11) {
    const at: [number, number, number, number] = [FACE.radius, up / 1000, 0.0003, 1];
    // The vermilion has the lines alone.
    const pore: number = full(...at, 0) - full(...at, 1);
    assert.ok(nclose(0.42 * (soft(...at, 0) - soft(...at, 1)), pore, 1e-12));
    assert.equal(soft(...at, 1), full(...at, 1));
    // A person without pores keeps the lines, and the share of the pores scales them alone.
    assert.equal(none!(...at, 0), full(...at, 1));
    assert.ok(nclose(twice!(...at, 0) - full(...at, 1), 2 * pore, 1e-12));
    if (pore < 0) ++pores;
  }
  assert.ok(pores > 0);
});

test("landmarks follow the wearer's own eyes, mouth and surface", (): void => {
  // A flat vertical face 80 mm ahead, with the eyes 70 mm above the mouth.
  const ahead: number = 0.08;
  const positions: number[] = [
    ahead, 1.4, -0.2, ahead, 1.4, 0.2, ahead, 1.8, 0.2, ahead, 1.8, -0.2,
    // A farther plane behind it must not be taken.
    0.01, 1.4, -0.2, 0.01, 1.4, 0.2, 0.01, 1.8, 0.2, 0.01, 1.8, -0.2,
  ];
  function eye(bone: "leftEye" | "rightEye", z: number): IAutoMovieResolvedBone {
    return {
      bone, worldPosition: { x: 0.07, y: 1.62, z },
      localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const skin: Parameters<typeof locateHumanFaceLandmarks>[0] = {
    bodyMesh: {
      positions, indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7], normals: null, uvs: null, skin: null,
    },
    restBones: [eye("leftEye", -0.031), eye("rightEye", 0.031)],
    mouth: { stomion: 1550, width: 24, upper: 8, lower: 9, subnasale: 1571, menton: [70, 1510] },
  };
  const face: IHumanFaceLandmarks = locateHumanFaceLandmarks(skin)!;
  // A face without depth unwraps almost as it lies.
  assert.ok(nclose(face.axis + face.radius, ahead, 1e-12));
  assert.ok(nclose(face.eye[0], 31, 0.02));
  assert.ok(nclose(face.eye[1], 1620, 1e-9));
  assert.ok(nclose(face.noseRoot[1], 1620, 1e-9), "a flat face has no nose");
  // The average hairline lies 0.44 of the way from the middle of the head to its vertex.
  assert.ok(nclose(face.foreheadTop, 1655 + 0.44 * 145, 1e-9));
  assert.deepEqual(
    [face.noseBase, face.upperLipBorder, face.lowerLipBorder, face.mouthLine, face.menton],
    [1571, 1558, 1541, 1550, 1510],
  );
  assert.equal(locateHumanFaceLandmarks({ ...skin, restBones: [] }), null);
});

test("nose, chin and curve of the face are read from the wearer's own surface", (): void => {
  /** A tent of one height over its middle. */
  const tent = (at: number, middle: number, below: number, above: number): number =>
    Math.max(0, 1 - (at < middle ? (middle - at) / below : (at - middle) / above));
  /** A face of 70 mm radius, a nose 34 mm wide whose tip is at 1585, a brow and a chin. */
  const forward = (up: number, across: number): number =>
    0.08 - across * across / 140000 + 0.02 * tent(up, 1585, 10, 37) * Math.max(0, 1 - Math.abs(across) / 17) +
    0.006 * Math.min(1, Math.max(0, (up - 1622) / 18)) + 0.008 * tent(up, 1525, 10, 10);
  const positions: number[] = [];
  const indices: number[] = [];
  const [wide, tall]: [number, number] = [121, 281];
  for (let j: number = 0; j < tall; ++j)
    for (let i: number = 0; i < wide; ++i) {
      positions.push(forward(1480 + j, i - 60), (1480 + j) / 1000, (i - 60) / 1000);
      if (i === 0 || j === 0) continue;
      const v: number = wide * j + i;
      indices.push(v, v - 1, v - wide - 1, v, v - wide - 1, v - wide);
    }
  function eye(bone: "leftEye" | "rightEye", z: number): IAutoMovieResolvedBone {
    return {
      bone, worldPosition: { x: 0.06, y: 1.62, z },
      localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const face: IHumanFaceLandmarks = locateHumanFaceLandmarks({
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    restBones: [eye("leftEye", -0.031), eye("rightEye", 0.031)],
    mouth: { stomion: 1550, width: 24, upper: 8, lower: 9, subnasale: 1575, menton: [70, 1510] },
  })!;
  assert.ok(Math.abs(face.noseRoot[1] - 1622) < 1.5, `root ${face.noseRoot[1]}`);
  assert.ok(Math.abs(face.noseWing[0] - 17) < 1.5 && Math.abs(face.noseWing[1] - 1585) < 1.5, `wing ${face.noseWing.join()}`);
  assert.ok(Math.abs(face.chin[1] - 1525) < 1.5, `chin ${face.chin[1]}`);
  assert.ok(face.radius > 0.07 && face.radius < 0.08, `radius ${face.radius}`);
  assert.ok(face.browPeak[1] > 1630 && face.eyeOuter[0] > face.eye[0] && face.eye[0] > face.noseWing[0]);
});

test("an open eye is placed on the face, not on the back of its pocket", (): void => {
  const ahead: number = 0.08;
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  function quad(x: number, low: number, high: number, bottom: number, top: number, owner: number): void {
    const at: number = positions.length / 3;
    positions.push(x, bottom, low, x, bottom, high, x, top, high, x, top, low);
    for (let k: number = 0; k < 4; ++k) coordinates.push(owner, 0, 0);
    indices.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  // A face with one gap per eye, 26 by 10 mm, and a pocket 40 mm behind it.
  quad(ahead, -0.2, 0.2, 1.4, 1.615, 0);
  quad(ahead, -0.2, 0.2, 1.625, 1.8, 0);
  quad(ahead, -0.018, 0.018, 1.615, 1.625, 0);
  for (const [low, high, mirror] of [[-0.044, -0.018, 0], [0.018, 0.044, 1]] as const) {
    quad(ahead - 0.04, low, high, 1.615, 1.625, 1 + mirror);
    // The pocket's wall starts on the face at each corner of the gap.
    const at: number = positions.length / 3;
    positions.push(ahead, 1.62, low, ahead, 1.62, high, ahead, 1.625, (low + high) / 2, ahead, 1.8, (low + high) / 2);
    for (let k: number = 0; k < 4; ++k) coordinates.push(k < 3 ? 1 + mirror : 0, 0, 0);
    indices.push(at, at + 1, at + 2, at, at + 2, at + 3, at + 2, at + 1, at + 3);
  }
  function eye(bone: "leftEye" | "rightEye", z: number): IAutoMovieResolvedBone {
    return {
      bone, worldPosition: { x: 0.068, y: 1.62, z },
      localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const face: IHumanFaceLandmarks = locateHumanFaceLandmarks({
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    coordinates: Float64Array.from(coordinates),
    owners: ["head.mass", "eye.pocket.mirror", "eye.pocket"],
    restBones: [eye("leftEye", -0.031), eye("rightEye", 0.031)],
    mouth: { stomion: 1550, width: 24, upper: 8, lower: 9, subnasale: 1571, menton: [70, 1510] },
  })!;
  assert.ok(nclose(face.eye[0], 1000 * face.radius * Math.atan(0.031 / face.radius), 1e-9));
  assert.ok(nclose(face.eyeOuter[0], 1000 * face.radius * Math.atan(0.044 / face.radius), 1e-9));
});
