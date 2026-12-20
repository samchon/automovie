import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { prepareHumanFaceUnitRegion } from "../face-units/prepareHumanFaceUnitRegion";
import { M_AVERAGE } from "../test/people/M_AVERAGE";

test("different lid chords reach both the skin rig and the recipient face registration", (): void => {
  const params = structuredClone(M_AVERAGE.params);
  params.head.face.eyePair.left.palpebralFissureLength = 26;
  params.head.face.eyePair.left.palpebralFissureHeight = 7;
  params.head.face.eyePair.right.palpebralFissureLength = 29;
  const body = AutoMovieHumanBodyLaw.prepare(params);
  assert.ok(body.success);
  const { faceLandmarks: right, mouth } = AutoMovieHumanPreparedSkin.bodyFace(body.value);
  const left = right.leftEye;
  assert.ok(left);
  assert.ok(left.globe[2] < 0 && right.globe[2] > 0);
  assert.ok(Math.abs(V.distance(left.endocanthion, left.exocanthion) - 26) < 1e-9);
  assert.ok(Math.abs(V.distance(right.endocanthion, right.exocanthion) - 29) < 1e-9);
  assert.ok(Math.abs(right.endocanthion[2] - left.endocanthion[2] - params.head.face.intercanthalWidth) < 1e-9);
  assert.equal(mouth.contact[0], right.stomion[1]);
  assert.ok(mouth.teeth.length > 0);
  const { frames, leftFrames } = AutoMovieHumanPreparedSkin.bodyFrames(body.value);
  assert.deepEqual(leftFrames.get("eye")!.origin, left.globe);
  assert.deepEqual(frames.get("eye")!.origin, right.globe);

  const region = prepareHumanFaceUnitRegion({
    positions: [...left.exocanthion, ...right.exocanthion].map((x) => x / 1000),
    coordinates: [0, 0, 0, 0, 0, 0],
    owners: ["head"],
    palette: ["head"],
    boneIndices: new Uint8Array(8),
    weights: [1, 0, 0, 0, 1, 0, 0, 0],
    rimSides: new Int8Array(2),
    lipContact: (): number => right.stomion[1],
    landmarks: right,
  });
  for (const [key, eye] of [["leftGlobe", left], ["rightGlobe", right]] as const) {
    const target: number[] = [0, 0, 0];
    region.spline.map(region.units.landmarks.get(key)!, target);
    for (let i: number = 0; i < 3; i++)
      assert.ok(Math.abs(target[i]! * 1000 - eye.globe[i]!) < 1e-6);
  }
});
