import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRig } from "../performance/retainedRigs";
import { prepareGripDrive } from "./prepareGripDrive";

const zero = { x: 0, y: 0, z: 0 };
const frame: Frame = { position: zero, rotation: Q.identity() };
const row: Reader.IAction = {
  performer: "a", action: "open", program: "move", occurrence: { root: "open", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, decisive: null, events: [],
  instants: ["start", "close", "middle", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
};
const bones: IAutoMovieResolvedBone[] = [];
for (const bone of ["rightHand", "rightLowerArm"] as const)
  bones[Index[bone]] = { bone, localRotation: frame.rotation, worldRotation: frame.rotation,
    worldPosition: bone === "rightHand" ? zero : { ...zero, y: 1 } };
const subject: Reader.ISubject = {
  id: "a", bones, root: frame, motion: null, placement: null, frames: [], clinical: null,
  polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [],
  coverage: null, surfaces: [], bindings: [],
};
const offset = { ...zero, x: 0.125 };
const rig: IRig = { parents: new Map(), sites: new Map([
  ["gripRight", { bone: "rightHand", frame: { ...frame, position: offset } }],
]) };
const prop = { id: "book", frame, points: {} };
const context: IGoalContext = {
  actors: new Set(["a"]), terminal: 4, rigs: new Map([["a", rig]]), base: () => subject,
  declarations: new Map([["book", prop]]), driven: new Map(),
  props: { declarations: [prop], sites: new Map(), drives: {
    has: (id) => id === "book", bound: () => null, station: () => undefined, at: () => undefined,
    pose: () => undefined, crankRadius: () => undefined,
  }, carrier(id, name, instant) {
    if (id !== "book" || name !== "edge") return undefined;
    const rotation = Q.prepareAxisAngle({ ...zero, z: 1 })((instant.filmSecond - 1) * 90);
    return { position: Q.rotateVector(rotation, { ...zero, x: 0.5 }), rotation };
  } },
};
const grip = {
  target: { type: "site", entity: "book", site: "edge" },
  effector: { type: "hand", side: "right", surface: "grip" },
  mechanism: { type: "swing", angle: 180 }, time: "close", holdEnd: "release", end: "end",
} as const;

test("the wrist follows the rotating leaf at the measured offset and returns without carrying the book", () => {
  const result = prepareGripDrive(context, new Map(), row, grip);
  assert.ok(result.value);
  const contact = result.value.contacts[0];
  assert.ok(contact && contact.support.kind === "prop" && contact.support.carries === false);
  assert.equal(contact.start, 1);
  assert.equal(contact.end, 3);
  // A half-metre leaf less the eighth-metre socket offset, allowing roundoff in the rotation.
  for (const [filmSecond, x, y] of [[3, -0.375, 0], [1, 0.375, 0], [2, 0, 0.375], [4, 0, 0]] as const) {
    const goal = result.value.arm.at({ filmSecond }, subject);
    assert.ok(goal.success && goal.value);
    assert.ok(vclose(goal.value.point, { x, y, z: 0 }, 16 * Number.EPSILON));
  }
});

/** Where the grip socket of the hand is, whichever way the hand is turned about it. */
function socketAt(arm: IGoalTrack, filmSecond: number) {
  const goal = arm.at({ filmSecond }, subject);
  assert.ok(goal.success && goal.value?.rotation);
  return Rigid.preparePoint({ position: goal.value.point, rotation: goal.value.rotation })(offset);
}

test("the fist goes around the axle of a crank on its pin and stays free to turn about it", () => {
  const crank: IGoalContext = {
    ...context, props: {
      ...context.props,
      carrier: (_id, _name, instant) =>
        ({ position: zero, rotation: Q.prepareAxisAngle({ ...zero, y: 1 })((instant.filmSecond - 1) * 90) }),
      drives: { ...context.props.drives!, crankRadius: () => 0.25 },
    },
  };
  const result = prepareGripDrive(crank, new Map(), row, { ...grip, mechanism: { type: "turn", angle: 180 } });
  assert.ok(result.value);
  const { arm } = result.value;
  // A quarter turn about +Y takes +X to -Z. Allow roundoff in the five turns between the axle and the socket.
  for (const [filmSecond, x, z] of [[3, -0.25, 0], [1, 0.25, 0], [2, 0, -0.25]] as const) {
    assert.ok(vclose(socketAt(arm, filmSecond), { x, y: 0, z }, 64 * Number.EPSILON));
    const [free] = arm.terms!({ filmSecond })!.free;
    assert.ok(free && free.share === 1 && free.motions.length === 1);
    const [pin] = free.motions;
    assert.equal(pin!.type, "turn");
    assert.ok(vclose(pin!.point, offset, 64 * Number.EPSILON));
    // The pin is parallel to the axle.
    const goal = arm.at({ filmSecond }, subject);
    assert.ok(goal.success && goal.value?.rotation);
    assert.ok(vclose(Q.rotateVector(goal.value.rotation, pin!.axis), { ...zero, y: 1 }, 64 * Number.EPSILON));
  }
});

test("a fingertip follows a button inward without claiming a grip or bearing weight", () => {
  const button: IGoalContext = {
    ...context, rigs: new Map([["a", { ...rig, sites: new Map([["indexTipRight", { bone: "rightHand", frame }]]) }]]),
    props: {
      ...context.props,
      carrier: (_id, _name, instant) => ({ ...frame, position: { ...zero, y: (1 - instant.filmSecond) / 256 } }),
    },
  };
  const result = prepareGripDrive(button, new Map(), row, { ...grip,
    effector: { ...grip.effector, surface: "indexTip" }, mechanism: { type: "press" } });
  assert.ok(result.value);
  assert.equal(result.value.contacts[0]?.kind, "bear");
  assert.equal(result.value.contacts[0]?.load, 0);
  for (const filmSecond of [2, 1, 2.5, 1.5]) {
    const goal = result.value.arm.at({ filmSecond }, subject);
    assert.ok(goal.success && goal.value);
    assert.ok(vclose(goal.value.point, { ...zero, y: (1 - filmSecond) / 256 }, 0));
  }
});

test("a free slide uses the rotated target axis and has no model stop", () => {
  const target = { type: "world", transform: { ...frame, rotation: { ...zero, z: 1, w: 0 } } } as const;
  const slide = prepareGripDrive(context, new Map(), row, {
    ...grip, target, mechanism: { type: "slide", travel: 0.5 },
  });
  assert.ok(slide.value);
  // The half turn of the target reverses the way of the slide, which is half done at the middle.
  assert.ok(vclose(socketAt(slide.value.arm, 2), { ...zero, x: -0.25 }, 64 * Number.EPSILON));
  const stop = prepareGripDrive(context, new Map(), row, {
    ...grip, target, mechanism: { type: "slide", travel: "forwardStop" },
  });
  assert.equal(stop.value, null);
  assert.deepEqual(stop.refusals.map(({ action, errors }) => [action, errors[0]?.kind]), [["open", "affordance"]]);
});

test("a supplied slider riding its own link already includes the travel and needs no second pose", () => {
  const slider: IGoalContext = {
    ...context, props: {
      ...context.props,
      participants: new Map([["book", { subject: "book", frame, points: {}, affordances: [{
        id: "edge", kind: "slider", rides: "edge", extent: null, travel: 0.5,
        frame: { translation: zero, rotation: frame.rotation, scale: { x: 1, y: 1, z: 1 } },
      }] }]]),
      drives: { ...context.props.drives!, pose: () => assert.fail("the moving link already applied the slide") },
      carrier(_id, name, instant) {
        assert.equal(name, "edge");
        return { ...frame, position: { ...zero, z: (instant.filmSecond - 1) / 4 } };
      },
    },
  };
  const result = prepareGripDrive(slider, new Map(), row, { ...grip, mechanism: { type: "slide", travel: 0.5 } });
  assert.ok(result.value);
  for (const filmSecond of [2, 1, 2])
    assert.ok(vclose(socketAt(result.value.arm, filmSecond), { ...zero, z: (filmSecond - 1) / 4 }, 64 * Number.EPSILON));
});
