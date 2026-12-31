import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieRigPose, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { activateHumanCalves } from "../muscle-bellies/activateHumanCalves";
import { createHumanHingeRig } from "../test/skin-rig/createHumanHingeRig";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { deriveHumanTubeRig } from "../test/skin-rig/deriveHumanTubeRig";
import { stateHumanValues } from "../test/skin-rig/stateHumanValues";
import { prepareAdmitHumanSkinPose } from "./prepareAdmitHumanSkinPose";
import { stateHumanSkinRig } from "./stateHumanSkinRig";

const hinged = createHumanHingeRig("hips", { x: 0, y: 0, z: 1 }, [
  { link: "leftLowerLeg", parent: "hips", at: { x: 0, y: -1, z: 0 }, most: 90 },
]);
const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser({
  ...hinged,
  rig: {
    ...hinged.rig,
    channels: ["jawOpen", "mouthSmileLeft"].map((id) => (
      { id, unit: "share", range: { least: 0, most: 1 }, rest: 0 }
    )),
  },
});
const { admit } = prepareAdmitHumanSkinPose(poser);
const poseOf = (...values: Parameters<typeof stateHumanValues>): IAutoMovieRigPose =>
  ({ root: null, values: stateHumanValues(...values) });

for (const id of ["carriage", "boom.joint"])
  test(`coordinate identity survives separators and omitted axes on ${id}`, (): void => {
    const source = createHumanHingeRig("rail", { x: 0, y: 1, z: 0 }, [
      { link: id, parent: "rail", at: { x: 1, y: 0, z: 0 }, most: 90 },
    ]);
    const channel = `${id}.flexion`;
    const machine = AutoMovieGeometryRigPoseOperations.prepareRigPoser({
      ...source,
      rig: {
        ...source.rig,
        channels: [{ id: channel, unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      },
    });
    const { admit: check } = prepareAdmitHumanSkinPose(machine);
    const separate = poseOf({ [id]: { flexion: 45 }, [channel]: 0.5 });
    const alias = poseOf({ [id]: 15 });
    const warnings = [separate.values, separate.values.slice().reverse()].map((values) => [
      check({ root: null, values }).warnings.map(({ value }) => value),
      check({ root: null, values: [...values, ...alias.values] }).warnings.map(({ value }) => value),
    ]);
    assert.deepEqual(warnings, [[[], [45]], [[], [45]]]);
  });

test("only a requested calf effort without sampled support warns after resolving duplicates", () => {
  const channels = [...activateHumanCalves.channels];
  const machine = AutoMovieGeometryRigPoseOperations.prepareRigPoser({ ...hinged, rig: { ...hinged.rig, channels } });
  const present = channels[0]!.id, empty = channels[1]!.id, absent = channels[2]!.id;
  const { admit: read } = prepareAdmitHumanSkinPose(machine, [
    { name: present.toUpperCase(), indices: [0], positions: [0, 1, 0], normals: null },
    { name: empty.toUpperCase(), indices: [0], positions: [1, 0, 0], normals: null },
    { name: empty, indices: [], positions: [], normals: null },
  ]);
  const off = poseOf({ [absent]: 0, [empty]: 0, [present]: 1 });
  assert.deepEqual(read(off).warnings, []);
  for (const id of [empty, absent]) {
    const on = poseOf({ [id]: 0.5 });
    const { warnings } = read(on);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0]!.severity, "warning");
    assert.equal(warnings[0]!.value, 0.5);
    assert.ok(warnings[0]!.reason.includes(id));
    const replaced = read({ root: null, values: [...on.values, ...off.values] });
    assert.equal(replaced.warnings.length, 1);
    assert.match(replaced.warnings[0]!.reason, /more than once/u);
  }
});

test("a retained calf row needs a position change to carry voluntary effort", () => {
  const channels = [...activateHumanCalves.channels];
  const machine = AutoMovieGeometryRigPoseOperations.prepareRigPoser({ ...hinged, rig: { ...hinged.rig, channels } });
  const flat = channels[0]!.id, driven = channels[1]!.id;
  const { admit: read } = prepareAdmitHumanSkinPose(machine, [
    { name: flat, positions: new Float32Array(3), normals: [0, 1, 0] },
    { name: flat.toUpperCase(), positions: [1, 0, 0], normals: null },
    { name: driven, indices: [0, 1], positions: [0, 0, 0, 0, 0, -1], normals: null },
  ]);
  assert.deepEqual(read(poseOf({ [flat]: 0, [driven]: 1 })).warnings, []);
  const { warnings } = read(poseOf({ [flat]: 0.5, [driven]: 1 }));
  assert.equal(warnings.length, 1);
  assert.ok(warnings[0]!.reason.includes(flat));
  assert.equal(warnings[0]!.value, 0.5);
});

test("a pose inside every limit is drawn as it is, without a word", (): void => {
  const pose: IAutoMovieRigPose = poseOf({ leftLowerLeg: { flexion: 90 }, jawOpen: 1 });
  const { place, ...checked } = admit(pose);
  assert.deepEqual(checked, { drawn: pose, warnings: [] });
  assert.deepEqual(place(), poser.pose(pose));
});

test("a value past its limit is told with the value that is drawn", (): void => {
  const { warnings } = admit(poseOf({ leftLowerLeg: { flexion: 120 } }));
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0]!.severity, "warning");
  assert.equal(warnings[0]!.value, 120);
  assert.match(warnings[0]!.reason, /leftLowerLeg\.flexion.*drawn at 90/u);
});

test("an angle past its limit by less than 0.001 radians brings no warning, a share by 0.001 does", (): void => {
  const warningsAt = (flexion: number): number =>
    admit(poseOf({ leftLowerLeg: { flexion } })).warnings.length;
  assert.equal(warningsAt(90.057), 0);
  assert.equal(warningsAt(90.058), 1);
  assert.equal(admit(poseOf({ jawOpen: 1 + 5e-7 })).warnings.length, 0);
  assert.equal(admit(poseOf({ jawOpen: 1.001 })).warnings.length, 1);
});

test("what the skin does not have and the earlier of two values are told", (): void => {
  const { warnings } = admit({
    root: null,
    values: [
      ...stateHumanValues({ head: { flexion: 10 }, leftLowerLeg: { flexion: 10, twist: 5 }, blink: 1 }),
      ...stateHumanValues({ leftLowerLeg: { flexion: 20 } }),
    ],
  });
  const values = warnings.map(({ value }) => value);
  values.sort((a, b) => String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0);
  assert.deepEqual(values, [1, 10, 10, 5]);
  for (const name of ["head.flexion", "leftLowerLeg.twist", "blink"])
    assert.ok(warnings.some(({ reason }) => reason.includes(`no "${name}"`)), name);
  assert.ok(warnings.some(({ reason }) => /leftLowerLeg\.flexion.*more than once/u.test(reason)));
});

/** A face with one channel for both inner brows, which plays half of each side that it lacks. */
const brows = AutoMovieGeometryRigPoseOperations.prepareRigPoser({
  ...hinged,
  rig: { ...hinged.rig, channels: [{ id: "browInnerUp", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
});

test.each(["constructor", "toString", "__proto__", "hasOwnProperty"])(
  "reports the unknown face channel %s after duplicates and clipping", (of): void => {
    const { admit: pose } = prepareAdmitHumanSkinPose(brows);
    const values = [
      { coordinate: { of: "browInnerUpLeft" }, value: 0.1 },
      { coordinate: { of }, value: 0.3 },
      { coordinate: { of: "browInnerUp" }, value: -0.2 },
      { coordinate: { of: "browInnerUpLeft" }, value: 1.5 },
    ];
    const { warnings, drawn } = pose({ root: null, values });
    assert.deepEqual(warnings.map(({ value }) => value), [0.1, 1.5, -0.2, 0.3]);
    assert.ok(warnings[3]!.reason.includes(`no "${of}"`));
    assert.deepEqual(drawn.values.at(-1), { coordinate: { of: "browInnerUp" }, value: 0.5 });
    assert.deepEqual(pose({ root: null, values: [values[0]!] }).warnings, []);
  },
);

test.each([
  // The last of two values counts before it is shared out.
  { stated: [["browInnerUpLeft", 1], ["browInnerUpLeft", 0]], drawn: 0, told: [1] },
  { stated: [["browInnerUpLeft", 0], ["browInnerUpLeft", 1]], drawn: 0.5, told: [0] },
  // Both sides are two channels, and each adds its half.
  { stated: [["browInnerUpLeft", 1], ["browInnerUpRight", 0.5]], drawn: 0.75, told: [] },
  { stated: [["browInnerUpLeft", 5]], drawn: 0.5, told: [5] },
  { stated: [["browInnerUp", -3], ["browInnerUpLeft", 1]], drawn: 0.5, told: [-3] },
  { stated: [["browInnerUpLeft", 7], ["browInnerUpLeft", 5]], drawn: 0.5, told: [7, 5] },
] as const)("a side of the brow that the face lacks is shared out once and told where it is cut, $stated", ({ stated, drawn, told }): void => {
  const pose: IAutoMovieRigPose = { root: null, values: stated.map(([of, value]) => ({ coordinate: { of }, value })) };
  const read = prepareAdmitHumanSkinPose(brows).admit(pose);
  assert.deepEqual(read.warnings.map(({ value }) => value), told);
  assert.deepEqual(read.drawn.values.at(-1), { coordinate: { of: "browInnerUp" }, value: drawn });
});

/** The rig of a small person whose eyes turn this far outward, with one channel that turns the left one. */
function eyesOf(outer: number): ReturnType<typeof prepareAdmitHumanSkinPose>["admit"] {
  const { skeleton, jointAxes, restFrames } = deriveHumanTubeRig(createHumanTubeConstruction(1, { eyeTurn: { outer } }));
  return prepareAdmitHumanSkinPose(AutoMovieGeometryRigPoseOperations.prepareRigPoser(stateHumanSkinRig({
    skeleton: { ...skeleton, helpers: [], floors: [] }, jointAxes, restFrames,
    expressionJoints: [{ channel: "eyeLookOutLeft", joint: "leftEye", flexion: 0, abduction: 0, twist: 40 }],
  }))).admit;
}

test("a gaze of 50 degrees is drawn where the eye goes to 55, and told where it goes to 44", (): void => {
  const pose: IAutoMovieRigPose = poseOf({ leftEye: { twist: 50 } });
  assert.deepEqual(eyesOf(55)(pose).warnings, []);
  const { warnings } = eyesOf(44)(pose);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!.reason, /leftEye\.twist.*drawn at 44/u);
});

test("a joint of the face that is stated beside its channel is told with the name of that channel", (): void => {
  const look = eyesOf(55);
  const { warnings } = look(poseOf({ leftEye: { twist: 10 }, eyeLookOutLeft: 1 }));
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!.reason, /"leftEye\.twist".*drawn at 10.*"eyeLookOutLeft"/u);
  // Both ask for the same turn, or only one of them asks.
  for (const pose of [poseOf({ leftEye: { twist: 40 }, eyeLookOutLeft: 1 }), poseOf({ leftEye: { twist: 10 } }), poseOf({ eyeLookOutLeft: 1 })])
    assert.deepEqual(look(pose).warnings, []);
});

test("a root whose turn is not of unit length is drawn as it is, and told", (): void => {
  const pose: IAutoMovieRigPose = { root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 } }, values: [] };
  const { drawn, warnings } = admit(pose);
  assert.deepEqual(drawn, pose);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!.reason, /length 2/u);
});

test("a root without a turn stands upright", (): void => {
  const position: IAutoMovieRigidTransform["position"] = { x: 1, y: 2, z: 3 };
  const { drawn, warnings } = admit({ root: { position, rotation: { x: 0, y: 0, z: 0, w: 0 } }, values: [] });
  assert.deepEqual(drawn.root, { position, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  assert.equal(warnings.length, 1);
});
