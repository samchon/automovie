import { vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGoalContext } from "../human-goals/IGoalContext";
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
  assert.ok(result.success);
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

test("a crank carries the grip around its axle without rolling the wrist", () => {
  const crank: IGoalContext = {
    ...context, props: {
      ...context.props, carrier: () => frame, drives: {
        ...context.props.drives!, crankRadius: () => 0.25,
        pose: (_id, instant) => ({ root: frame, links: {}, travels: { edge: (instant.filmSecond - 1) * 90 } }),
      },
    },
  };
  const result = prepareGripDrive(crank, new Map(), row, { ...grip, mechanism: { type: "turn", angle: 180 } });
  assert.ok(result.success);
  for (const [filmSecond, x, z] of [[3, -0.375, 0], [1, 0.125, 0], [2, -0.125, -0.25]] as const) {
    const goal = result.value.arm.at({ filmSecond }, subject);
    assert.ok(goal.success && goal.value);
    assert.ok(vclose(goal.value.point, { x, y: 0, z }, 16 * Number.EPSILON));
  }
});

test("a fingertip follows a button inward without claiming a grip or bearing weight", () => {
  const button: IGoalContext = {
    ...context, rigs: new Map([["a", { ...rig, sites: new Map([["indexTipRight", { bone: "rightHand", frame }]]) }]]),
    props: {
      ...context.props, carrier: () => frame, drives: {
        ...context.props.drives!,
        pose: (_id, instant) => ({ root: frame, links: {}, travels: { edge: (instant.filmSecond - 1) / 256 } }),
      },
    },
  };
  const result = prepareGripDrive(button, new Map(), row, { ...grip,
    effector: { ...grip.effector, surface: "indexTip" }, mechanism: { type: "press" } });
  assert.ok(result.success);
  assert.equal(result.value.contacts[0]?.kind, "bear");
  assert.equal(result.value.contacts[0]?.load, 0);
  for (const filmSecond of [2, 1, 2.5, 1.5]) {
    const goal = result.value.arm.at({ filmSecond }, subject);
    assert.ok(goal.success && goal.value);
    assert.equal(goal.value.point.y, filmSecond === 1 ? 0 : -(filmSecond - 1) / 256);
  }
});

test("a free slide uses the rotated target axis and has no model stop", () => {
  const target = { type: "world", transform: { ...frame, rotation: { ...zero, z: 1, w: 0 } } } as const;
  const slide = prepareGripDrive(context, new Map(), row, {
    ...grip, target, mechanism: { type: "slide", travel: 0.5 },
  });
  assert.ok(slide.success);
  const middle = slide.value.arm.at({ filmSecond: 2 }, subject);
  assert.ok(middle.success && middle.value);
  assert.equal(middle.value.point.x, -0.125);
  const stop = prepareGripDrive(context, new Map(), row, {
    ...grip, target, mechanism: { type: "slide", travel: "forwardStop" },
  });
  assert.ok(!stop.success && stop.errors[0]?.kind === "affordance");
});

test("a slider's wrist follows the entered coordinate once in the joint's local frame", () => {
  const jacket = { id: "jacket", points: {}, frame, travels: { zip: 0.05 } };
  const pivot = { ...frame, rotation: { ...zero, z: 1, w: 0 } };
  const slider: IGoalContext = {
    ...context, declarations: new Map([[jacket.id, jacket]]),
    props: {
      declarations: [jacket], sites: new Map(),
      carrier: (_id, name) => name === "zip" ? pivot : frame,
      drives: {
        ...context.props.drives!, has: (id) => id === jacket.id,
        pose: (_id, instant) => ({ root: frame, links: {},
          travels: { zip: instant.filmSecond === 1 ? jacket.travels.zip : 0.12 } }),
      },
    },
  };
  const result = prepareGripDrive(slider, new Map(), row, {
    ...grip, target: { type: "site", entity: jacket.id, site: "zip" },
    mechanism: { type: "slide", travel: "forwardStop" },
  });
  assert.ok(result.success);
  for (const [filmSecond, coordinate] of [[1, 0.05], [3, 0.12]] as const) {
    const goal = result.value.arm.at({ filmSecond }, subject);
    assert.ok(goal.success && goal.value);
    assert.equal(goal.value.point.x, offset.x - coordinate);
  }
});

test("a supplied slider riding its own link already includes the travel and needs no second pose", () => {
  let reads = 0;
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
        ++reads;
        return { ...frame, position: { ...zero, z: (instant.filmSecond - 1) / 4 } };
      },
    },
  };
  const result = prepareGripDrive(slider, new Map(), row, { ...grip, mechanism: { type: "slide", travel: 0.5 } });
  assert.ok(result.success);
  const before = reads;
  for (const filmSecond of [2, 1, 2]) {
    const goal = result.value.arm.at({ filmSecond }, subject);
    assert.ok(goal.success && goal.value);
    assert.deepEqual(goal.value.point, { x: -offset.x, y: 0, z: (filmSecond - 1) / 4 });
  }
  assert.equal(reads - before, 3);
});
