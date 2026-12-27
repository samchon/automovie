import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import { locateHumanFaceLandmarks } from "./locateHumanFaceLandmarks";

/** Both eyes, 62 mm apart and 1620 mm high. */
function eyes(ahead: number): IAutoMovieResolvedBone[] {
  return (["leftEye", "rightEye"] as const).map((bone): IAutoMovieResolvedBone => ({
    bone, worldPosition: { x: ahead, y: 1.62, z: bone === "leftEye" ? -0.031 : 0.031 },
    localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  }));
}

test("landmarks follow the wearer's own eyes, mouth and surface", (): void => {
  // A flat vertical face 80 mm ahead, with the eyes 70 mm above the mouth.
  const ahead: number = 0.08;
  const positions: number[] = [
    ahead, 1.4, -0.2, ahead, 1.4, 0.2, ahead, 1.8, 0.2, ahead, 1.8, -0.2,
    // A farther plane behind it must not be taken.
    0.01, 1.4, -0.2, 0.01, 1.4, 0.2, 0.01, 1.8, 0.2, 0.01, 1.8, -0.2,
  ];
  const skin: Parameters<typeof locateHumanFaceLandmarks>[0] = {
    bodyMesh: {
      positions, indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7], normals: null, uvs: null, skin: null,
    },
    restBones: eyes(0.07),
    mouth: { stomion: 1550, width: 24, upper: 8, lower: 9, subnasale: 1571, menton: [70, 1510] },
  };
  const face: IHumanFaceLandmarks = locateHumanFaceLandmarks(skin)!;
  // A face without depth unwraps almost as it lies.
  assert.ok(nclose(face.axis + face.radius, ahead, 1e-12));
  assert.ok(nclose(face.eye[0], 31, 0.02));
  assert.ok(nclose(face.eye[1], 1620, 1e-9));
  assert.ok(nclose(face.noseRoot[1], 1620, 1e-9), "a flat face has no nose");
  // The average hairline lies 0.70 of the way from the middle of the head to its vertex (Farkas 1994 tr-n norm).
  assert.ok(nclose(face.foreheadTop, 1655 + 0.7 * 145, 1e-9));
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
  // This vertex starts two triangles at the chin. Neither the nose nor the
  // eyes should ask for its forward coordinate. The chin walks once per mm.
  const chin: number = 3 * (60 * wide + 100);
  const depth: number = positions[chin]!;
  let reads: number = 0;
  Object.defineProperty(positions, chin, { get: () => {
    ++reads;
    return depth;
  } });
  const face: IHumanFaceLandmarks = locateHumanFaceLandmarks({
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    restBones: eyes(0.06),
    mouth: { stomion: 1550, width: 24, upper: 8, lower: 9, subnasale: 1575, menton: [70, 1510] },
  })!;
  assert.ok(reads > 0 && reads <= 6, `chin vertex reads ${reads}`);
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
  const face: IHumanFaceLandmarks = locateHumanFaceLandmarks({
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    coordinates: Float64Array.from(coordinates),
    owners: ["head.mass", "eye.pocket.mirror", "eye.pocket"],
    restBones: eyes(0.068),
    mouth: { stomion: 1550, width: 24, upper: 8, lower: 9, subnasale: 1571, menton: [70, 1510] },
  })!;
  assert.ok(nclose(face.eye[0], 1000 * face.radius * AutoMovieGeometryMath.atan2(0.031 / face.radius, 1), 1e-9));
  assert.ok(nclose(face.eyeOuter[0], 1000 * face.radius * AutoMovieGeometryMath.atan2(0.044 / face.radius, 1), 1e-9));
});
