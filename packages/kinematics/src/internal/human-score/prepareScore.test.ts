import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { handSites } from "../human-hand/handSites";
import type { IRig } from "../performance/retainedRigs";
import { prepareScore } from "./prepareScore";
import { prepareTypingClock } from "./prepareTypingClock";
import { prepareVoiceClock } from "./prepareVoiceClock";

const identity = Q.identity();
const level = { type: "level", level: "trained" } as const;

function makeArmRig(): { rig: IRig; actor: (root: Frame) => Reader.ISubject } {
  const bone = (
    name: Bone,
    parent: Bone | null,
    translation: { x: number; y: number; z: number },
  ): IAutoMovieBone => ({
    bone: name,
    parent,
    rest: { translation, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
    constraint: null,
  });
  const skeleton: IAutoMovieSkeleton = {
    id: "score-arm",
    bones: [
      bone("hips", null, { x: 0, y: 0.95, z: 0 }),
      bone("rightUpperArm", "hips", { x: -0.18, y: 0.45, z: 0 }),
      bone("rightLowerArm", "rightUpperArm", { x: -0.28, y: 0, z: 0 }),
      bone("rightHand", "rightLowerArm", { x: -0.26, y: 0, z: 0 }),
      bone("rightIndexProximal", "rightHand", { x: -0.07, y: 0, z: 0 }),
      bone("rightIndexIntermediate", "rightIndexProximal", { x: -0.03, y: 0, z: 0 }),
      bone("rightIndexDistal", "rightIndexIntermediate", { x: -0.02, y: 0, z: 0 }),
      bone("rightMiddleProximal", "rightHand", { x: -0.075, y: 0, z: -0.02 }),
      bone("rightMiddleIntermediate", "rightMiddleProximal", { x: -0.035, y: 0, z: 0 }),
      bone("rightMiddleDistal", "rightMiddleIntermediate", { x: -0.025, y: 0, z: 0 }),
    ],
  };
  const resolveRaw = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const resolve: NonNullable<IRig["resolve"]> = (pose) => K.indexResolvedBones(resolveRaw(pose));
  const rig: IRig = {
    human: true,
    skeleton,
    resolve,
    parents: new Map(skeleton.bones.map(({ bone: b, parent }) => [b, parent])),
    sites: new Map([
      ["indexTipRight", { bone: "rightIndexDistal", frame: { position: { x: -0.02, y: 0, z: 0 }, rotation: identity } }],
      ["middleTipRight", { bone: "rightMiddleDistal", frame: { position: { x: -0.02, y: 0, z: 0 }, rotation: identity } }],
    ]),
  };
  const opening = { skeleton: skeleton.id, root: null, joints: [] };
  const bones = resolve(opening);
  return {
    rig,
    actor: (root: Frame): Reader.ISubject => ({
      id: "a", root, motion: { pose: opening, expression: null }, bones, placement: null, frames: [],
      clinical: null, polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [],
      layers: [], coverage: null, surfaces: [], bindings: [],
    }),
  };
}

describe("prepareTypingClock", () => {
  test("includes entry transport, ordered keystrokes, pauseAfter and hand overrides", () => {
    const plain = prepareTypingClock({ keyboard: "kb", text: "fj", start: "start" }, level, "seed-1", 0, 0.45);
    assert.ok(plain.success);
    assert.equal(plain.value.start, 0);
    assert.equal(plain.value.contacts.length, 2);
    const [f, j] = plain.value.contacts;
    assert.equal(f!.side, "left");
    assert.equal(f!.digit, "indexTip");
    assert.equal(j!.side, "right");
    assert.equal(j!.digit, "indexTip");
    assert.ok(f!.touch > 0.35, "entry transport precedes first key contact");
    assert.ok(f!.touch < f!.down && f!.down <= f!.lift && f!.lift < f!.rest);
    assert.ok(plain.value.returnEnd !== undefined && plain.value.returnEnd > j!.rest, "typing includes return transport");
    assert.equal(plain.value.seconds, plain.value.returnEnd);
    assert.ok(plain.value.anchors.press1! < plain.value.anchors.press2!);

    const paused = prepareTypingClock(
      { keyboard: "kb", text: "fj", start: "start", pauseAfter: { key: 1, duration: 0.5 } },
      level, "seed-1", 0, 0.45,
    );
    assert.ok(paused.success);
    const gapPlain = plain.value.anchors.press2! - plain.value.anchors.press1!;
    const gapPaused = paused.value.anchors.press2! - paused.value.anchors.press1!;
    assert.ok(Math.abs((gapPaused - gapPlain) - 0.5) < 1e-12);

    const oneHand = prepareTypingClock(
      { keyboard: "kb", text: "fj", hands: "right", start: "start" }, level, "seed-1",
    );
    assert.ok(oneHand.success);
    assert.deepEqual(oneHand.value.contacts.map((c) => [c.side, c.digit]), [
      ["right", "indexTip"],
      ["right", "indexTip"],
    ]);
    assert.ok(oneHand.value.contacts[0]!.rest < oneHand.value.contacts[1]!.touch);

    const badChar = prepareTypingClock({ keyboard: "kb", text: "A", start: "start" }, level, "seed-1");
    assert.equal(badChar.success, false);
  });
});

describe("prepareVoiceClock", () => {
  test("a chord can reuse an assigned digit on the other available hand", () => {
    const voice = prepareVoiceClock({
      instrument: { type: "strings", prop: "harp", prefix: "wire" },
      notes: [
        { pitch: 70, time: 0, duration: 0.4, digit: "indexTip" },
        { pitch: 72, time: 0, duration: 0.4, digit: "indexTip" },
      ],
      sides: ["right", "left"],
      start: "start",
      time: "start",
    });
    assert.ok(voice.success);
    assert.deepEqual(voice.value.contacts.map(({ side, site }) => [side, site]),
      [["right", "wire70"], ["left", "wire72"]]);
  });
  test("offsets notes by the resolved time instant and respects return end", () => {
    const voice = prepareVoiceClock({
      instrument: { type: "keys", prefix: "key", prop: "piano", zero: 20, travel: 0.01 },
      notes: [
        { pitch: 60, time: 0, duration: 0.4 },
        { pitch: 64, time: 0.5, duration: 0.4 },
      ],
      sides: ["right"],
      start: "start",
      time: "play",
      end: "back",
    }, { start: 0, time: 0.8, end: 2.4, duration: 3 });
    assert.ok(voice.success);
    assert.equal(voice.value.start, 0);
    assert.equal(voice.value.returnEnd, 2.4);
    assert.equal(voice.value.contacts[0]!.site, "key40");
    assert.equal(voice.value.contacts[1]!.site, "key44");
    assert.equal(voice.value.anchors.press1, 0.8);
    assert.equal(voice.value.anchors.press2, 1.3);
    assert.ok(voice.value.contacts[0]!.touch > 0 && voice.value.contacts[0]!.touch < 0.8);
    assert.ok(voice.value.seconds < 2.4);

    const tooLate = prepareVoiceClock({
      instrument: { type: "keys", prefix: "key", prop: "piano", zero: 20, travel: 0.01 },
      notes: [{ pitch: 60, time: 0, duration: 1.8 }],
      sides: ["right"],
      start: "start",
      time: "play",
      end: "back",
    }, { start: 0, time: 0.8, end: 2.4, duration: 3 });
    assert.equal(tooLate.success, false);
  });

  test("assigns fretted stops and strum crossings within the strum window", () => {
    const guitar = prepareVoiceClock({
      instrument: {
        type: "fretted", fretPrefix: "fret", prop: "guitar", frets: 20, stop: "left", sound: "strum",
        strings: [{ site: "string3", pitch: 55 }, { site: "string2", pitch: 59 }],
      },
      strums: [{ time: 0.8, start: 0.7, end: 1.05 }],
      notes: [
        { pitch: 59, time: 0.8, duration: 0.42, fretTiming: { site: "string3", stop: 0.58, sound: 0.8 } },
        { pitch: 64, time: 0.8, duration: 0.42, fretTiming: { site: "string2", stop: 0.58, sound: 0.86 } },
      ],
      start: "start",
      time: "play",
      end: "end",
    });
    assert.ok(guitar.success);
    const stops = guitar.value.contacts.filter((c) => c.side === "left");
    const strums = guitar.value.contacts.filter((c) => c.side === "right");
    assert.deepEqual(stops.map((c) => [c.site, c.fret, c.digit]), [
      ["string3", 4, "indexTip"],
      ["string2", 5, "middleTip"],
    ]);
    assert.equal(strums.length, 2);
    assert.deepEqual(strums[0]!.strum, { start: 0.7, end: 1.05 });
    assert.equal(guitar.value.anchors.press1, 0.8);
    assert.equal(guitar.value.anchors.press2, 0.86);
  });
});

describe("prepareScore", () => {
  test("emits non-bearing hand contacts with measured digit region and follows a moving carrier", () => {
    const { rig, actor } = makeArmRig();
    const score = prepareVoiceClock({
      instrument: { type: "keys", prefix: "key", prop: "piano", zero: 20, travel: 0.01 },
      notes: [{ pitch: 60, time: 0.3, duration: 0.25, side: "right", digit: "indexTip" }],
      sides: ["right"],
      start: "start",
      time: "play",
    }, { start: 0, time: 0, duration: 1 });
    assert.ok(score.success);

    const row: Reader.IAction = {
      performer: "a", action: "play", program: "play", occurrence: { root: "play", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, entryBase: "standing", exitBase: "standing",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: 1 }],
    };
    const action: IHumanAction = { row, score: score.value, parts: [] };
    assert.deepEqual(handSites([action], "a"), ["indexTipRight"]);

    // Carrier translates along +X at 0.5 m/s while the piano moves with it.
    const rootAt = (t: number): Frame => ({ position: { x: 0.5 * t, y: 0, z: 0 }, rotation: identity });
    const keyAt = (t: number): Frame => ({
      position: { x: 0.5 * t - 0.16, y: 1.02 - (t >= 0.3 && t <= 0.55 ? 0.01 : 0), z: 0.32 },
      rotation: identity,
    });
    const context: IGoalContext = {
      actors: new Set(["a"]),
      rigs: new Map([["a", rig]]),
      declarations: new Map([["piano", { id: "piano", frame: keyAt(0), fixed: false, points: {} }]]),
      driven: new Map(),
      terminal: 1,
      base: (_id, instant) => actor(rootAt(instant.filmSecond)),
      props: {
        declarations: [{ id: "piano", frame: keyAt(0), fixed: false, points: {} }],
        sites: new Map(),
        carrier: (id, site, instant) => (id === "piano" && site === "key40" ? keyAt(instant.filmSecond) : undefined),
      },
    };
    const prepared = prepareScore(context, row, score.value);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(prepared.value.contacts.length, 1);
    const [contact] = prepared.value.contacts;
    assert.equal(contact!.part, "rightHand");
    assert.equal(contact!.kind, "bear");
    assert.equal(contact!.load, 0);
    assert.equal(contact!.region, "indexTipRight");
    assert.deepEqual(contact!.support, { kind: "prop", subject: "piano", point: "key40", carries: false });

    const [track] = prepared.value.arms;
    assert.ok(track?.pickup);
    const basePose = { skeleton: rig.skeleton!.id, root: null, joints: [] };
    const atPress = track.pickup(0.3, basePose, rootAt(0.3));
    const tipBone = atPress.bones[Index.rightIndexDistal]!;
    const tipWorld = Rigid.preparePoint(rootAt(0.3))(
      Rigid.preparePoint(Rigid.bone(tipBone))(rig.sites.get("indexTipRight")!.frame.position),
    );
    assert.ok(V.distance(tipWorld, keyAt(0.3).position) <= 0.001, `tip misses moving key by ${V.distance(tipWorld, keyAt(0.3).position)} m`);

    // Absent `end` keeps the hand at the final pose at the track's terminal left limit.
    const heldAtEnd = track.at({ filmSecond: 1, side: "left" }, actor(rootAt(1)));
    assert.ok(heldAtEnd.success && heldAtEnd.value && heldAtEnd.value.fitted);

    // Missing measured digit site refuses cleanly.
    const missingSite = prepareScore(
      { ...context, rigs: new Map([["a", { ...rig, sites: new Map() }]]) },
      row,
      score.value,
    );
    assert.equal(missingSite.success, false);
  });

  test("aligns an off-axis digit offset along the shoulder ray near full arm reach", () => {
    const { rig, actor } = makeArmRig();
    // Place an angled tip off the rest -X axis so flat palm orientations miss
    // full reach while aligning the actual offset vector along the ray succeeds.
    const angledRig: IRig = {
      ...rig,
      sites: new Map([
        ...rig.sites,
        ["thumbTipRight", { bone: "rightHand", frame: { position: { x: -0.06, y: 0, z: 0.08 }, rotation: identity } }],
      ]),
    };
    const score = prepareVoiceClock({
      instrument: { type: "keys", prefix: "key", prop: "piano", zero: 20, travel: 0.01 },
      notes: [{ pitch: 60, time: 0.3, duration: 0.25, side: "right", digit: "thumbTip" }],
      sides: ["right"],
      start: "start",
      time: "play",
    }, { start: 0, time: 0, duration: 1 });
    assert.ok(score.success);

    const row: Reader.IAction = {
      performer: "a", action: "play", program: "play", occurrence: { root: "play", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, entryBase: "standing", exitBase: "standing",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: 1 }],
    };
    const root: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: identity };
    // Shoulder is at (-0.18, 1.40, 0), arm links are 0.28 + 0.26 = 0.54 m,
    // and |offset| = hypot(0.06, 0.08) = 0.10 m -> max reach is 0.64 m.
    // At z = 0.625 m a flat palm leaves wrist > 0.54 m away, whereas aligning
    // the thumb offset along the shoulder ray places wrist at 0.525 m <= 0.54 m.
    const keyFrame = (t: number): Frame => ({
      position: { x: -0.18, y: 1.40 - (t >= 0.3 && t <= 0.55 ? 0.01 : 0), z: 0.625 },
      rotation: identity,
    });
    const context: IGoalContext = {
      actors: new Set(["a"]),
      rigs: new Map([["a", angledRig]]),
      declarations: new Map([["piano", { id: "piano", frame: keyFrame(0), fixed: false, points: {} }]]),
      driven: new Map(),
      terminal: 1,
      base: () => actor(root),
      props: {
        declarations: [{ id: "piano", frame: keyFrame(0), fixed: false, points: {} }],
        sites: new Map(),
        carrier: (id, site, instant) => (id === "piano" && site === "key40" ? keyFrame(instant.filmSecond) : undefined),
      },
    };
    const prepared = prepareScore(context, row, score.value);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const [track] = prepared.value.arms;
    assert.ok(track?.pickup);
    const basePose = { skeleton: angledRig.skeleton!.id, root: null, joints: [] };
    const atPress = track.pickup(0.3, basePose, root);
    const handBone = atPress.bones[Index.rightHand]!;
    const tipWorld = Rigid.preparePoint(Rigid.bone(handBone))(angledRig.sites.get("thumbTipRight")!.frame.position);
    assert.ok(V.distance(tipWorld, keyFrame(0.3).position) <= 0.001);
  });

  test("frets a two-finger chord on a forward-facing neck within fingertip tolerance", () => {
    const { rig, actor } = makeArmRig();
    const score = prepareVoiceClock({
      instrument: {
        type: "fretted", fretPrefix: "fret", prop: "guitar", frets: 20, stop: "right", sound: "none",
        strings: [{ site: "string3", pitch: 55 }, { site: "string2", pitch: 59 }],
      },
      notes: [
        { pitch: 59, time: 0.4, duration: 0.4, side: "right", digit: "indexTip", fretTiming: { site: "string3", stop: 0.3, sound: 0.4 } },
        { pitch: 64, time: 0.4, duration: 0.4, side: "right", digit: "middleTip", fretTiming: { site: "string2", stop: 0.3, sound: 0.4 } },
      ],
      sides: ["right"],
      start: "start",
      time: "play",
    }, { start: 0, time: 0, duration: 1 });
    assert.ok(score.success);
    const row: Reader.IAction = {
      performer: "a", action: "play", program: "play", occurrence: { root: "play", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, entryBase: "standing", exitBase: "standing",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: 1 }],
    };
    const root: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: identity };
    // Fretboard normal faces +Z (forward); strings run along +X; frets cross +X.
    const neckRot = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
    const siteMap: Record<string, Frame> = {
      string3: { position: { x: -0.15, y: 1.25, z: 0.36 }, rotation: neckRot },
      string2: { position: { x: -0.15, y: 1.23, z: 0.36 }, rotation: neckRot },
      fret4: { position: { x: -0.22, y: 1.24, z: 0.36 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
      fret5: { position: { x: -0.20, y: 1.24, z: 0.36 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
    };
    const context: IGoalContext = {
      actors: new Set(["a"]),
      rigs: new Map([["a", rig]]),
      declarations: new Map([["guitar", { id: "guitar", frame: siteMap.string3!, fixed: false, points: {} }]]),
      driven: new Map(),
      terminal: 1,
      base: () => actor(root),
      props: {
        declarations: [{ id: "guitar", frame: siteMap.string3!, fixed: false, points: {} }],
        sites: new Map(),
        carrier: (id, site) => (id === "guitar" && site !== undefined ? siteMap[site] : undefined),
      },
    };
    const prepared = prepareScore(context, row, score.value);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const [track] = prepared.value.arms;
    assert.ok(track?.pickup);
    const basePose = { skeleton: rig.skeleton!.id, root: null, joints: [] };
    const atStop = track.pickup(0.4, basePose, root);
    const indexTip = Rigid.preparePoint(Rigid.bone(atStop.bones[Index.rightIndexDistal]!))(
      rig.sites.get("indexTipRight")!.frame.position,
    );
    const middleTip = Rigid.preparePoint(Rigid.bone(atStop.bones[Index.rightMiddleDistal]!))(
      rig.sites.get("middleTipRight")!.frame.position,
    );
    assert.ok(V.distance(indexTip, { x: -0.22, y: 1.25, z: 0.36 }) <= 0.001);
    assert.ok(V.distance(middleTip, { x: -0.20, y: 1.23, z: 0.36 }) <= 0.001);
  });
});
