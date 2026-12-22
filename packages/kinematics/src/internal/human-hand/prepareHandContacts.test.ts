import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { contactHands, handSites, prepareHandContacts } from "./prepareHandContacts";
import { prepareHeldKeys } from "./prepareHeldKeys";

const zero = { x: 0, y: 0, z: 0 };
const up = { ...zero, y: 1 };
const root = { position: { ...zero, x: 3 }, rotation: Q.identity() };
const actor: Reader.ISubject = {
  id: "a", root, motion: null, bones: null, placement: null, frames: [], clinical: null, polygon: null,
  velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
};

// Each of three links and the pad contributes one unit along the same
// axis. Turning the last link changes the tangent without moving the pad.
function link(bone: Bone, parent: Bone | null): IAutoMovieBone {
  return {
    bone, parent,
    rest: { translation: parent ? up : zero, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } },
    axes: { flexion: up, abduction: { ...zero, z: 1 }, twist: { ...zero, x: 1 } },
    constraint: { flexion: bone === "rightThumbDistal" ? { min: 0, max: 90 } : null, abduction: null, twist: null },
  };
}
const skeleton: IAutoMovieSkeleton = { id: "hand", bones: [
  link("rightHand", null), link("rightThumbMetacarpal", "rightHand"),
  link("rightThumbProximal", "rightThumbMetacarpal"), link("rightThumbDistal", "rightThumbProximal"),
] };
const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const rig: IRig = {
  skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
  sites: new Map([["thumbPadRight", { bone: "rightThumbDistal", frame: { position: up, rotation: Q.identity() } }]]),
};
const surface = { position: { ...root.position, y: 4 }, rotation: { ...zero, z: 1, w: 0 } };
const point = { key: "contact.point", value: 0, unit: "m", overridden: false,
  source: { type: "derived", formula: "Exact integer offsets and identity rotations at contact", from: [] } } as const;
const row: Reader.IAction = {
  performer: actor.id, action: "tap", program: "gesture", occurrence: { root: "tap", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: "standing", exitBase: "standing",
  defaults: [point], variations: [], requested: undefined, decisive: null, events: [],
  instants: ["start", "touch", "release", "lift", "end"].map((name, filmSecond) => ({ name, filmSecond })),
};

function tap(target: Target = { type: "world", transform: surface }): IHumanAction {
  const pad = { type: "contact", digit: "thumbPad", target } as const;
  return { row, parts: [{ type: "handSequence", props: { side: "right", keys: [
    { time: "touch", digits: [pad] },
    { time: "release", digits: [{ ...pad, hold: false }] },
    { time: "lift", digits: [{ type: "pose", digit: "thumb", flexion: [0, 0, 60] }] },
  ] } }] };
}

function prepare(humans: IHumanAction[], base: IGoalContext["base"] = () => actor) {
  return prepareHandContacts({ timing: {
    interval: { start: 0, end: 8 }, humans, performers: [actor.id], actions: humans.map((action) => action.row),
    tracks: [], calls: [], cues: [], events: [], interactions: [],
  } }, {
    actors: new Set([actor.id]), rigs: new Map([[actor.id, rig]]), terminal: 8, base,
    declarations: new Map(), driven: new Map(), props: { declarations: [], sites: new Map() },
  });
}

/** The first thing wrong in the first refused action. */
function fault({ refusals }: ReturnType<typeof prepareHandContacts>) {
  return refusals[0]?.errors[0];
}

test("a finger on a fixed wrist presses to where it is nearest and each finger has one key", () => {
  function chord(travel: number, duplicate = false): IHumanAction {
    const key = {
      digit: "thumbPad", target: { type: "world", transform: surface },
      touch: "start", time: "touch", hold: "release", rest: "lift", travel,
    } as const;
    return { row, parts: [{ type: "pressSites", props: {
      arms: "kept", side: "right", start: "start", contacts: duplicate ? [key, key] : [key],
    } }] };
  }
  const held = chord(0);
  const result = prepare([held]);
  assert.ok(result.value.apply && result.value.consumed.has(held.parts[0]!));
  for (const filmSecond of [3, 1, 2, 1]) {
    const shown = result.value.apply({ filmSecond }, actor);
    assert.ok(shown.success && shown.value.motion?.pose.joints.length === 3);
  }
  // The surface normal points down, so the stop of a positive travel lies beyond the straight finger.
  // The finger stays straight below it, and the audit of the contact measures the gap.
  const far = prepare([chord(1)]);
  assert.ok(far.value.apply);
  const reached = far.value.apply({ filmSecond: 1 }, actor);
  assert.ok(reached.success && reached.value.bones);
  const tip = rigSite(rig, reached.value.bones, "thumbPadRight");
  assert.ok(tip && vclose(tip.position, { ...zero, y: 4 }, 1e-9));
  const conflict = prepare([chord(0, true)]);
  assert.equal(fault(conflict)?.kind, "duplicate");
});

test("a press on a kept arm refuses the clock of a hand that travels", () => {
  const key = {
    digit: "thumbPad", target: { type: "world", transform: surface },
    touch: "start", time: "touch", hold: "release", rest: "lift", travel: 0,
  } as const;
  const chord = { arms: "kept", side: "right", start: "start", contacts: [key] } as const;
  for (const [props, segments] of [
    [{ ...chord, time: "start" }, ["tap", "time"]],
    [{ ...chord, end: "end" }, ["tap", "end"]],
    [{ ...chord, contacts: [{ ...key, after: 1 }] }, ["tap", "contacts", 0, "after"]],
  ] as const) {
    const refused = fault(prepare([{ row, parts: [{ type: "pressSites", props }] }]));
    assert.equal(refused?.kind, "service");
    assert.deepEqual(refused?.segments, segments);
  }
});

test("a held thumb follows its entered pad offset with two site reads for the entire action", () => {
  const action: IHumanAction = { row, parts: [{ type: "handDriveHeld", props: {
    side: "right", prop: "tool", by: { digit: "thumb", site: "lever" },
    start: "start", time: "touch", holdEnd: "release", end: "end",
  } }] };
  const sites = new Map(rig.sites);
  sites.set("gripRight", { bone: "rightHand", frame: root });
  const reads: number[] = [];
  const result = prepareHandContacts({ timing: {
    interval: row.interval, humans: [action], performers: [actor.id], actions: [row],
    tracks: [], calls: [], cues: [], events: [], interactions: [],
  } }, {
    actors: new Set([actor.id]), rigs: new Map([[actor.id, { ...rig, sites }]]), terminal: 4, base: () => actor,
    declarations: new Map(), driven: new Map(), props: { declarations: [], sites: new Map(), drives: {
      has: () => true, station: () => undefined, pose: () => undefined, bound: () => null, crankRadius: () => undefined,
      at(prop, site, instant) {
        assert.equal(prop, "tool");
        assert.equal(site, "lever");
        reads.push(instant.filmSecond);
        // Rotation around the line through the pad leaves its position fixed.
        return { position: zero, rotation: instant.filmSecond ? { ...up, w: 0 } : Q.identity() };
      },
    } },
    custody: [{ prop: "tool", carrier: actor.id, interval: row.interval, site: "gripRight",
      bone: "rightHand", moving: false, frame: root }],
  });
  assert.ok(result.value.apply);
  for (let i = 100; i >= 0; --i) {
    const shown: ReturnType<ApplyGoals> = result.value.apply({ filmSecond: i / 25 }, actor);
    assert.ok(shown.success);
    if (i) assert.equal(shown.value.motion?.pose.joints.length, 3);
  }
  assert.deepEqual(reads, [0, 1]);
});

test("a measured pinch keeps the point of the strip that is nearest to the pad at both stops", () => {
  // The same finger with hinges that bend it in the plane of X and Y.
  const hinged: IAutoMovieSkeleton = { id: "hinged", bones: skeleton.bones.map((bone) => ({ ...bone,
    axes: { flexion: { ...zero, z: 1 }, abduction: up, twist: { ...zero, x: 1 } },
    constraint: { flexion: bone.parent ? { min: -90, max: 90 } : null, abduction: null, twist: null } })) };
  const solve = K.prepareResolvePose(hinged, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const sites = new Map(rig.sites);
  sites.set("gripRight", { bone: "rightHand", frame: root });
  const bending: IRig = { ...rig, sites, skeleton: hinged, resolve: (pose) => K.indexResolvedBones(solve(pose)) };
  const entered = (["rightThumbMetacarpal", "rightThumbProximal", "rightThumbDistal"] as const)
    .map((bone) => ({ bone, flexion: 20, abduction: null, twist: null }));
  const held = prepareHeldKeys({
    actors: new Set([actor.id]), rigs: new Map([[actor.id, bending]]), terminal: 4, base: () => actor,
    declarations: new Map(), driven: new Map(), props: { declarations: [], sites: new Map(), drives: {
      has: () => true, station: () => undefined, pose: () => undefined, bound: () => null, crankRadius: () => undefined,
      at: (_prop, _site, instant) =>
        ({ position: { x: instant.filmSecond === 2 ? 1 : 0, y: 2, z: 0 }, rotation: Q.identity() }),
    } },
    custody: [{ prop: "tool", carrier: actor.id, interval: row.interval, site: "gripRight",
      bone: "rightHand", moving: false, frame: root }],
  }, { ...row, defaults: [] }, { side: "right", prop: "tool", by: { digit: "thumb", site: "lever" },
    start: "touch", time: "release", holdEnd: "lift", end: "end",
  }, new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond])), actor, entered, { length: 2, width: 2 });
  assert.ok(held.success);
  const padAt = (second: number) => rigSite(bending, bending.resolve!({ skeleton: hinged.id, root: null,
    joints: [...held.value.read(second, false).joints] }), "thumbPadRight")!.position;
  const open = padAt(1), closed = padAt(2);
  // The bent pad enters 1.85 m to one side of the strip and above it, so the nearest point is
  // the end of the upper face. That point moves along with the strip, one metre to the side.
  assert.ok(nclose(Math.abs(open.x), 1, Film.FILM_SITE) && nclose(open.y, 3, Film.FILM_SITE));
  assert.ok(vclose(closed, { ...open, x: open.x + 1 }, 2 * Film.FILM_SITE));
});

test("the displayed pad checks its held frame, releases, and retains its exit through a gap", () => {
  const action = tap();
  assert.deepEqual(handSites([action], actor.id), ["thumbPadRight"]);
  assert.deepEqual([...contactHands([action], actor.id)], ["right"]);
  assert.equal(contactHands([action], "other").size, 0);
  const next: IHumanAction = {
    row: { ...row, action: "extend", entry: 5, interval: { start: 5, end: 8 },
      instants: [{ name: "start", filmSecond: 5 }, { name: "end", filmSecond: 8 }] },
    parts: [{ type: "handSequence", props: { side: "right", keys: [
      { time: "end", digits: [{ type: "pose", digit: "thumb", flexion: [0, 0, 0] }] },
    ] } }],
  };
  let reads = 0;
  const result = prepare([next, action], () => { ++reads; return actor; });
  assert.ok(result.value.apply);
  assert.equal(result.value.consumed.size, 2);
  const { apply } = result.value;
  const prepared = reads;
  for (const [filmSecond, angle] of [[5, 60], [1.5, 0], [8, 0], [4.5, 60], [2, 0], [6.5, 30]] as const) {
    const shown = apply({ filmSecond }, actor);
    assert.ok(shown.success);
    assert.equal(shown.value.motion?.pose.joints.find((joint) => joint.bone === "rightThumbDistal")?.flexion, angle);
  }
  const shifted = { ...actor, root: { ...root, position: zero } };
  const miss = apply({ filmSecond: 1.5 }, shifted);
  assert.ok(!miss.success && miss.errors[0]?.kind === "reach");
  assert.equal(apply({ filmSecond: 2 }, shifted).success, false);
  assert.equal(apply({ filmSecond: 2.5 }, shifted).success, true);
  assert.equal(reads, prepared);
});

test("a missing phone keeps its reference path even when no contact tolerance is bound", () => {
  const action = tap({ type: "site", entity: "phone", site: "screen" });
  const result = prepare([{ ...action, row: { ...row, defaults: [] } }]);
  assert.equal(fault(result)?.kind, "reference");
  assert.deepEqual(fault(result)?.segments, ["phone"]);
});

test("an absent or provisional precision cannot admit a contact", () => {
  for (const defaults of [[], [{ ...point, source: { type: "provisional", missing: "pad survey" } }]] as const) {
    const result = prepare([{ ...tap(), row: { ...row, defaults } }]);
    assert.deepEqual(fault(result)?.segments, ["contact.point"]);
  }
});

test("matching only the pad point and normal cannot admit a reversed tangent", () => {
  const target: Target = { type: "world", transform: { ...surface, rotation: { ...zero, x: 1, w: 0 } } };
  const result = prepare([tap(target)]);
  assert.equal(fault(result)?.kind, "reach");
});

test("of two simultaneous sequences on one digit the second is refused and the first keeps it", () => {
  const result = prepare([tap(), { ...tap(), row: { ...row, action: "again" } }]);
  assert.deepEqual(result.refusals.map(({ action, errors }) => [action, errors[0]?.kind]), [["again", "conflict"]]);
  assert.ok(result.value.apply && result.value.consumed.size === 1);
});

test("two faulty sequences are both refused, and the sound one beside them is laid", () => {
  const named = (action: string, target?: Target): IHumanAction => ({ ...tap(target), row: { ...row, action } });
  const result = prepare([named("lost", { type: "site", entity: "phone", site: "screen" }), tap(),
    named("turned", { type: "world", transform: { ...surface, rotation: { ...zero, x: 1, w: 0 } } })]);
  assert.deepEqual(result.refusals.map(({ action, errors }) => [action, errors[0]?.kind]),
    [["lost", "reference"], ["turned", "reach"]]);
  assert.deepEqual(result.value.performers, [actor.id]);
});
