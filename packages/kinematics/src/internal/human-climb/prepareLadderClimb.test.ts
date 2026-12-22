import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IClockFacts } from "../performance/IClockFacts";
import type { IRig } from "../performance/retainedRigs";
import { prepareLadderClimbClock } from "./prepareLadderClimbClock";
import { prepareLadderClimbTrack } from "./prepareLadderClimbTrack";

const IDENTITY = Q.identity();
const approach = { facing: 35, lead: "right", grips: "rungs" } as const;
const holds = { prefix: "rung", rails: ["leftRail", "rightRail"] } as const;
const measures: Partial<Record<keyof IAutoMovieBodyMeasure, number>> = {
  stature: 1.75, hipHeight: 0.9, shoulderHeight: 1.4, handBreadth: 0.09, thigh: 0.4, shank: 0.4,
  shoulderHalfWidth: 0.2, upperArm: 0.3, forearm: 0.27,
  footLength: 0.26, footBreadth: 0.1, heel: 0.06,
};
const measure = (name: keyof IAutoMovieBodyMeasure) => measures[name];

function ladderStations(opts: {
  id?: string;
  x?: number;
  z?: number;
  yaw?: number;
  rungs?: number;
  spacing?: number;
  width?: number;
  diameter?: number;
  lean?: number;
  includeRoot?: boolean;
  landingY?: number;
} = {}): IClockFacts["stations"] {
  const {
    id = "ladder", x = 0, z = 0.35, yaw = 180, rungs = 10,
    spacing = 0.3, width = 0.41, diameter = 0.03, lean = 0,
    includeRoot = true, landingY,
  } = opts;
  const rot = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw);
  const out: IClockFacts["stations"][number][] = [];
  if (includeRoot) out.push({ id, frame: { position: { x, y: 0, z }, rotation: rot } });
  const totalLen = (rungs + 1) * spacing;
  const halfRail = (width + diameter) / 2;
  for (const [site, sign] of [["leftRail", 1], ["rightRail", -1]] as const) {
    const off = Q.rotateVector(rot, { x: sign * halfRail, y: totalLen / 2, z: 0 });
    out.push({
      id, site, aperture: diameter, length: totalLen,
      frame: { position: { x: x + off.x, y: off.y, z: z + off.z }, rotation: rot },
    });
  }
  for (let i = 1; i <= rungs; ++i) {
    const off = Q.rotateVector(rot, { x: 0, y: i * spacing, z: lean * i * spacing });
    out.push({
      id, site: `rung${i}`, aperture: diameter, length: width,
      frame: { position: { x: x + off.x, y: off.y, z: z + off.z }, rotation: rot },
    });
  }
  if (landingY !== undefined) {
    out.push({
      id: "deck", site: "top",
      frame: { position: { x, y: landingY, z: z + 0.5 }, rotation: IDENTITY },
    });
  }
  return out;
}

function makeRig(onResolve: () => void): IRig {
  function seg(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return { bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "climber",
    bones: [
      seg("hips", null, 0, 0.9),
      seg("spine", "hips", 0, 0.2),
      seg("chest", "spine", 0, 0.25),
      seg("leftUpperLeg", "hips", 0.1, 0),
      seg("leftLowerLeg", "leftUpperLeg", 0, -0.4),
      seg("leftFoot", "leftLowerLeg", 0, -0.4),
      seg("rightUpperLeg", "hips", -0.1, 0),
      seg("rightLowerLeg", "rightUpperLeg", 0, -0.4),
      seg("rightFoot", "rightLowerLeg", 0, -0.4),
      seg("leftUpperArm", "chest", 0.2, 0.05),
      seg("leftLowerArm", "leftUpperArm", 0.3, 0),
      seg("leftHand", "leftLowerArm", 0.27, 0),
      seg("rightUpperArm", "chest", -0.2, 0.05),
      seg("rightLowerArm", "rightUpperArm", -0.3, 0),
      seg("rightHand", "rightLowerArm", -0.27, 0),
    ],
  };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return {
    human: true,
    skeleton,
    parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent] as const)),
    sites: new Map([
      ["gripLeft", { bone: "leftHand", frame: { position: { x: 0.06, y: 0, z: 0 }, rotation: IDENTITY } }],
      ["gripRight", { bone: "rightHand", frame: { position: { x: -0.06, y: 0, z: 0 }, rotation: IDENTITY } }],
      ["ballLeft", { bone: "leftFoot", frame: { position: { x: 0, y: -0.1, z: 0.12 }, rotation: IDENTITY } }],
      ["ballRight", { bone: "rightFoot", frame: { position: { x: 0, y: -0.1, z: 0.12 }, rotation: IDENTITY } }],
      ["soleLeft", { bone: "leftFoot", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: IDENTITY } }],
      ["soleRight", { bone: "rightFoot", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: IDENTITY } }],
    ]),
    resolve(pose) {
      onResolve();
      return K.indexResolvedBones(resolve(pose));
    },
  };
}

function makeAction(part: Extract<IHumanAction.Part, { type: "climb" }>, seconds: number): IHumanAction {
  return {
    parts: [part],
    row: {
      performer: "a", action: "climb", program: "climbLadder",
      occurrence: { root: "climb", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: seconds },
      entryBase: "standing", exitBase: "hanging", defaults: [], variations: [],
      requested: undefined, decisive: seconds, events: [],
      instants: [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: seconds }],
    },
  };
}

test("climb uses declared sites and requires measured holds and body dimensions", () => {
  const entry: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
  const part = {
    type: "climb" as const,
    props: { route: { type: "ladder" as const, ...approach, lead: "left" as const, ladder: "ladder", rungs: 2,
      holds: { prefix: "bar", rails: ["a", "b"] as const } }, start: "start", end: "end" },
  };
  const stations = ladderStations().map((s) => ({ ...s, site:
    s.site === "leftRail" ? "a" : s.site === "rightRail" ? "b" : s.site?.replace("rung", "bar") }));
  const input = { part, entry, seconds: 8, stations, measure };
  const plan = prepareLadderClimbClock(input);
  assert.ok(plan.success, JSON.stringify(plan));
  assert.equal(plan.value.rungSites[0]!.site, "bar1");
  assert.deepEqual(plan.value.beats.slice(1, 5).map((b) => b.limb), ["leftHand", "leftFoot", "rightHand", "rightFoot"]);
  for (const missing of ["footLength", "heel", "shoulderHeight", "handBreadth"])
    assert.ok(!prepareLadderClimbClock({ ...input, measure: (name) => name === missing ? undefined : measure(name) }).success);
  const { props } = part;
  assert.ok(prepareLadderClimbClock({ ...input, part: { ...part, props: { ...props, hands: ["right", "left"] } } }).success);
  const single = prepareLadderClimbClock({ ...input, part: { ...part, props: { ...props, hands: ["right"] } } });
  assert.ok(!single.success);
  assert.deepEqual(single.errors[0]!.segments, ["props", "hands"]);
  for (const site of ["a", "b", "bar1", "bar2"])
    assert.ok(!prepareLadderClimbClock({ ...input,
      stations: stations.map((s) => s.site === site ? { ...s, aperture: undefined } : s),
    }).success);
});

test("four-beat rung climb plans ipsilateral beats, preserves >=3 contacts, and binds rest rig once", () => {
  const entry: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
  const part = {
    type: "climb" as const,
    props: { route: { type: "ladder" as const, ...approach, holds, ladder: "ladder", rungs: 3 }, start: "start", end: "end" },
  };
  const clock = prepareLadderClimbClock({ part, entry, seconds: 10, stations: ladderStations(), measure });
  assert.ok(clock.success, JSON.stringify(clock));
  assert.equal(clock.value.exitBase, "hanging");
  assert.ok(clock.value.anchors.handsOn! > 0);
  assert.ok(clock.value.anchors.move1! < clock.value.anchors.move2!);
  assert.equal(clock.value.beats.filter((b) => b.kind === "move").length, 12);

  let reads = 0;
  const track = prepareLadderClimbTrack(clock.value, makeRig(() => ++reads), makeAction(part, 10), []);
  assert.ok(track.success, JSON.stringify(track));
  assert.equal(reads, 1);

  // Verify >= 3 limbs remain on the ladder at every instant from handsOn through end.
  const handsOn = clock.value.anchors.handsOn!;
  for (let i = 0; i <= 100; ++i) {
    const t = handsOn + (10 - handsOn) * i / 100;
    const pose = track.value.at(t, false);
    const held = (["leftHand", "rightHand", "leftFoot", "rightFoot"] as const).filter((limb) => {
      const key = limb === "leftHand" ? "leftArm" : limb === "rightHand" ? "rightArm" : limb === "leftFoot" ? "leftLeg" : "rightLeg";
      return pose.limbs[key]?.planted;
    }).length;
    assert.ok(held >= 3, `expected >= 3 planted limbs at ${t.toFixed(3)} s, got ${held}`);
  }
  assert.ok(track.value.at(10, false).root.position.y > track.value.at(0, false).root.position.y + 0.5);
  assert.ok(track.value.contacts.some((c) => c.part === "leftHand" && c.kind === "grip" && c.end === 10));
  assert.ok(track.value.contacts.some((c) => c.part === "rightHand" && c.kind === "grip" && c.end === 10));
});

test("rails grip on a 180-degree rotated ladder assigns climber-space left/right rails consistently", () => {
  const entry: Frame = { position: { x: 1.5, y: 0, z: 2.25 }, rotation: IDENTITY };
  const part = {
    type: "climb" as const,
    props: { route: { type: "ladder" as const, ...approach, holds, ladder: "rails", rungs: 1, grips: "rails" as const }, start: "start", end: "end" },
  };
  const stations = ladderStations({ id: "rails", x: 1.5, z: 2.6, yaw: 180, rungs: 5 });
  const clock = prepareLadderClimbClock({ part, entry, seconds: 8, stations, measure });
  assert.ok(clock.success, JSON.stringify(clock));
  // Climber faces +Z -> climber left is +X -> rail with larger X must be rails.left!
  assert.ok(clock.value.rails.left.position.x > clock.value.rails.right.position.x);
  const track = prepareLadderClimbTrack(clock.value, makeRig(() => {}), makeAction(part, 8), []);
  assert.ok(track.success, JSON.stringify(track));
  const pose = track.value.at(8, false);
  assert.ok(pose.limbs.leftArm!.point.x > pose.limbs.rightArm!.point.x);
});

test("climbLadderAccess ascends onto a fixed landing and ends standing with hands free", () => {
  const entry: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
  const part = {
    type: "climb" as const,
    props: {
      route: {
        type: "ladder" as const, ...approach, holds, ladder: "ladder", rungs: 3,
        landing: { prop: "deck", point: "top" },
      },
      start: "start", end: "end",
    },
  };
  const stations = ladderStations({ rungs: 4, landingY: 1.2 });
  const clock = prepareLadderClimbClock({ part, entry, seconds: 16, stations, measure });
  assert.ok(clock.success, JSON.stringify(clock));
  assert.equal(clock.value.exitBase, "standing");
  assert.ok(vclose(clock.value.exit.position, { x: 0, y: 1.2, z: 0.85 }, 1e-12));
  const track = prepareLadderClimbTrack(clock.value, makeRig(() => {}), makeAction(part, 16), []);
  assert.ok(track.success, JSON.stringify(track));
  // Both hands release the ladder before end.
  assert.ok(!track.value.contacts.some((c) => (c.part === "leftHand" || c.part === "rightHand") && c.end === 16));
});

test("invalid ladder geometry, placement, spacing, leaning, and rung counts are refused", () => {
  const entry: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
  const climbPart = (rungs: number, landing?: { prop: string; point: string }) => ({
    type: "climb" as const,
    props: { route: { type: "ladder" as const, ...approach, holds, ladder: "ladder", rungs, ...(landing ? { landing } : {}) }, start: "start", end: "end" },
  });
  // Non-fixed ladder (missing root station)
  assert.equal(prepareLadderClimbClock({ part: climbPart(3), entry, seconds: 10, stations: ladderStations({ includeRoot: false }), measure }).success, false);
  // Leaning ladder
  assert.equal(prepareLadderClimbClock({ part: climbPart(3), entry, seconds: 10, stations: ladderStations({ lean: 0.25 }), measure }).success, false);
  // Spacing outside OSHA [0.25, 0.36]
  assert.equal(prepareLadderClimbClock({ part: climbPart(3), entry, seconds: 10, stations: ladderStations({ spacing: 0.20 }), measure }).success, false);
  assert.equal(prepareLadderClimbClock({ part: climbPart(3), entry, seconds: 10, stations: ladderStations({ spacing: 0.42 }), measure }).success, false);
  // Zero / fractional rungs
  assert.equal(prepareLadderClimbClock({ part: climbPart(0), entry, seconds: 10, stations: ladderStations(), measure }).success, false);
  assert.equal(prepareLadderClimbClock({ part: climbPart(1.5), entry, seconds: 10, stations: ladderStations(), measure }).success, false);
  // Too few rungs above hands
  assert.equal(prepareLadderClimbClock({ part: climbPart(9), entry, seconds: 10, stations: ladderStations({ rungs: 10 }), measure }).success, false);
  // Climber facing away
  const away: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180) };
  assert.equal(prepareLadderClimbClock({ part: climbPart(3), entry: away, seconds: 10, stations: ladderStations(), measure }).success, false);
  // Climber too far from rungs
  const far: Frame = { position: { x: 0, y: 0, z: -1.5 }, rotation: IDENTITY };
  assert.equal(prepareLadderClimbClock({ part: climbPart(3), entry: far, seconds: 10, stations: ladderStations(), measure }).success, false);
  // Climber laterally outside rails
  const outside: Frame = { position: { x: 0.8, y: 0, z: 0 }, rotation: IDENTITY };
  assert.equal(prepareLadderClimbClock({ part: climbPart(3), entry: outside, seconds: 10, stations: ladderStations(), measure }).success, false);
  // Missing landing prop
  assert.equal(prepareLadderClimbClock({ part: climbPart(3, { prop: "missing", point: "top" }), entry, seconds: 10, stations: ladderStations(), measure }).success, false);
  // Check V import used cleanly
  assert.ok(V.distance(entry.position, far.position) > 1);
});
