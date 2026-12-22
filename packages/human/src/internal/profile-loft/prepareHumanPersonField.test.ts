import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import { placeHumanFace } from "./placeHumanFace";
import { prepareHumanPersonField } from "./prepareHumanPersonField";

const survey = createRegisteredHumanSurvey();
const parameters: IAutoMovieHumanParameters = survey.parameters;
const station = (name: string): AutoMovieVector3Tuple => {
  const { x, y, z } = survey.bind!.flatMap(({ stations }) => stations)
    .find(({ joints }) => (joints as readonly string[]).includes(name))!.position;
  return [1000 * x, 1000 * y, 1000 * z];
};
const joints: IHumanLoftPreset["joints"] = { hips: station("hips"), neck: station("neck"), head: station("head"), leftEye: station("leftEye") };

/** Round sections across a line between two joints. */
function tube(from: string, to: string, radius: number): IHumanLoftPart {
  return {
    path: [{ joint: from }, { joint: to }], front: [0, 0, 1], detail: 5, symmetric: "around",
    profiles: [0.1, 0.5, 0.9].map((fraction) => ({
      plane: { type: "across", segment: 0, fraction },
      points: Array.from({ length: 9 }, (_, i): readonly [number, number] =>
        [radius * Math.sin(Math.PI * i / 8), radius * Math.cos(Math.PI * i / 8)]),
    })),
  };
}

/** A figure drawn on a shorter skeleton with a small face. */
const shift = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [0.95 * x, 0.92 * y, z - 10];
const drawn: IHumanLoftPreset["joints"] = Object.fromEntries(Object.entries(joints).map(([name, at]) => [name, shift(at)]));
const eye: AutoMovieVector3Tuple = drawn.leftEye!;
const mark = (x: number, y: number, z: number): AutoMovieVector3Tuple => [x, eye[1] + y, eye[2] + z];
const preset: IHumanLoftPreset = {
  joints: drawn, assembly: "trunk",
  parts: { trunk: tube("hips", "neck", 130), head: tube("neck", "head", 60) },
  landmarks: {
    vertex: mark(0, 115, -70), opisthocranion: mark(0, 30, -165), eurion: mark(75, 45, -90),
    glabella: mark(0, 24, 20), frontotemporale: mark(52, 35, 2), zygion: mark(64, -20, -40),
    nasion: mark(0, 6, 16), pronasale: mark(0, -35, 30), subnasale: mark(0, -45, 15),
    labraleSuperius: mark(0, -57, 14), stomion: mark(0, -65, 11), labraleInferius: mark(0, -74, 12),
    sublabiale: mark(0, -83, 7), pogonion: mark(0, -98, 5), menton: mark(0, -108, -5), cervical: mark(0, -105, -45),
    endocanthion: mark(eye[0] - 13, -2, 8), exocanthion: mark(eye[0] + 14, 1, 2), cheilion: mark(24, -66, 3),
    tragion: mark(70, -10, -90), gonion: mark(50, -85, -70),
    alare: mark(17, -42, 12), palpebraleSuperius: mark(eye[0], 6, 11), palpebraleInferius: mark(eye[0], -5, 11.5),
    superaurale: mark(88, 24, -105), subaurale: mark(74, -38, -98), postaurale: mark(88, 8, -125),
    otobasionSuperius: mark(77, 15, -95), helix: mark(90, -10, -118), mastoid: mark(70, -10, -118),
  },
  places: [
    "vertex", "opisthocranion", "eurion", "glabella", "frontotemporale", "zygion", "subnasale", "alare", "stomion",
    "pogonion", "menton", "cheilion", "tragion", "gonion", "endocanthion", "exocanthion", "palpebraleSuperius",
    "palpebraleInferius", "superaurale", "subaurale", "postaurale", "otobasionSuperius", "helix",
  ],
};
const measures = humanBodyAnatomyResolve(parameters);
const near = (actual: readonly number[], expected: readonly number[], tolerance: number): void =>
  actual.forEach((value, axis) => assert.ok(Math.abs(value - expected[axis]!) < tolerance, `${actual} is not ${expected}`));

test("the measured breadths of a head place its paired landmarks", (): void => {
  const face = (head: Partial<NonNullable<IAutoMovieHumanParameters["head"]>>) =>
    placeHumanFace(preset, joints, { ...parameters, head: { ...humanHeadAnatomyResolve(parameters), ...head } }, measures);
  const own = face({
    length: 200, cephalicIndex: 80, bitragionBreadth: 150, faceWidth: 141, minimumFrontalWidth: 109, mandibularWidth: 107,
  });
  assert.deepEqual(
    [own.eurion, own.tragion, own.zygion, own.frontotemporale, own.gonion].map((place) => Math.round(2 * place![0] * 1e6) / 1e6),
    [160, 150, 141, 109, 107]);
  for (const name of ["vertex", "glabella", "subnasale", "stomion", "menton"] as const) assert.equal(own[name]![0], 0);
  // The head is as long as it is measured, and the face runs downward in order.
  assert.ok(Math.abs(own.glabella![2] - own.opisthocranion![2] - 200) < 12);
  const heights: number[] = (["vertex", "glabella", "subnasale", "stomion", "pogonion", "menton"] as const).map((name) => own[name]![1]);
  assert.deepEqual(heights, [...heights].sort((a, b) => b - a));
  assert.deepEqual(placeHumanFace({ ...preset, places: undefined }, joints, parameters, measures), {});
  assert.throws(() => placeHumanFace({ ...preset, places: ["cervical"] }, joints, parameters, measures), /cervical/u);
});

test("a wider nose, longer lids and a larger ear move their own landmarks only", (): void => {
  const resolved = humanHeadAnatomyResolve(parameters);
  const [left, ear] = [resolved.face.eyePair.left, resolved.earPair.left];
  const face = (nose: number, long: number, high: number, size: number): Partial<IHumanLoftPreset["landmarks"]> => {
    const lids = { ...left, palpebralFissureLength: long, palpebralFissureHeight: high };
    const auricle = { ...ear, length: 60 * size, breadth: 30 * size, protrusion: 20 * size };
    return placeHumanFace(preset, joints, { ...parameters, head: { ...resolved,
      face: { ...resolved.face, nose: { ...resolved.face.nose, width: nose }, eyePair: { left: lids, right: lids } },
      earPair: { left: auricle, right: auricle },
    } }, measures);
  };
  const [small, large] = [face(30, 26, 9, 1), face(44, 30, 11, 1.2)];
  assert.deepEqual([small.alare![0], large.alare![0]], [15, 22]);
  assert.ok(Math.abs(large.exocanthion![0] - small.exocanthion![0] - 4) < 1e-9);
  for (const [places, high] of [[small, 9], [large, 11]] as const) {
    assert.ok(Math.abs(places.palpebraleSuperius![1] - places.palpebraleInferius![1] - high) < 1e-9);
    // Before the pupil the margins of the lids stay as far from the middle of the eye as they are drawn.
    for (const name of ["palpebraleSuperius", "palpebraleInferius"] as const) assert.ok(Math.abs(
      V.norm(V.sub(places[name]!, joints.leftEye!)) - V.norm(V.sub(preset.landmarks[name], eye))) < 1e-9);
  }
  const reach = (places: Partial<IHumanLoftPreset["landmarks"]>): number[] => [
    V.norm([0, places.superaurale![1] - places.subaurale![1], places.superaurale![2] - places.subaurale![2]]),
    places.helix![0] - places.tragion![0],
  ];
  near(reach(small), [60, 20], 1e-9);
  near(reach(large), [72, 24], 1e-9);
  for (const name of ["vertex", "glabella", "stomion", "menton", "tragion", "gonion"] as const) assert.deepEqual(large[name], small[name]);
});

test("a person's map takes the landmarks to the person's own places", (): void => {
  const carry = prepareHumanPersonField(preset, joints, parameters);
  const places = placeHumanFace(preset, joints, parameters, measures);
  // The lids give way to the eyeball next to them.
  for (const name of preset.places!.filter((name) => !/canthion|palpebrale/u.test(name)))
    near(carry(preset.landmarks[name]), places[name]!, 1e-5);
  for (const name of ["palpebraleSuperius", "palpebraleInferius"] as const) near(carry(preset.landmarks[name]), places[name]!, 1);
});

test("the skin next to an eye keeps its distance to the eyeball on both sides", (): void => {
  const carry = prepareHumanPersonField(preset, joints, parameters);
  const [x, y, z] = joints.leftEye!;
  near(carry(eye), joints.leftEye!, 1e-9);
  for (const side of [1, -1])
    for (const turn of [0, 1, 2, 3, 4, 5]) {
      const way: AutoMovieVector3Tuple = [Math.cos(turn), Math.sin(turn) * 0.6, Math.sin(turn) * 0.8];
      const off: AutoMovieVector3Tuple = V.scale(way, humanEyeGlobeDimensions.radial);
      const own: AutoMovieVector3Tuple = carry([side * (eye[0] + off[0]), eye[1] + off[1], eye[2] + off[2]]);
      const held: AutoMovieVector3Tuple = V.sub(own, [side * x, y, z]);
      assert.ok(Math.abs(V.norm(held) - humanEyeGlobeDimensions.radial) < 1e-9);
      // It slides over the ball and never turns to its other side.
      assert.ok(V.dot(held, [side * way[0], way[1], way[2]]) > 0.7 * humanEyeGlobeDimensions.radial);
    }
  // The passage into the free skin has no step.
  for (let far = 10; far < 30; far += 0.5) {
    const at = (reach: number): AutoMovieVector3Tuple => carry([eye[0] + 0.6 * reach, eye[1] - 0.8 * reach, eye[2]]);
    assert.ok(V.norm(V.sub(at(far + 0.5), at(far))) < 2, `a step at ${far} mm`);
  }
});

test("the drawing stays as it is on its own skeleton without girths, places and bodies", (): void => {
  const { places, ...bare } = preset;
  assert.ok(places);
  const carry = prepareHumanPersonField(bare, drawn, parameters);
  for (const point of [[90, 1000, 40], eye, V.add(eye, [12, 9, 5]), [0, 1300, -80]] as AutoMovieVector3Tuple[])
    near(carry(point), point, 1e-9);
});
