import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { prepareBracedMeeting } from "./prepareBracedMeeting";

// Roundoff from the two rotations and the circle intersection.
const PRECISION: number = 32 * Number.EPSILON;
const RADIUS: number = 0.05;
const rotation = Q.identity();
const origin = { position: { x: 0, y: 0, z: 0 }, rotation };

/** Two right arms with 0.5 m forearms, their shoulders level with an elbow on the pad. */
function setup(size: { width: number; depth: number }, a: { z: number; upper: number }, b: { z: number; upper: number }) {
  const pad = { prop: "desk", point: "top" };
  const table = { id: pad.prop, frame: { position: { ...origin.position }, rotation }, fixed: true, points: {} };
  const meeting: Meeting.IShareArmWrestle = {
    kind: "armWrestle", over: origin.position, surface: pad, elbows: { first: pad, second: pad },
    roles: [
      { name: "first", subject: "a", side: "right" },
      { name: "second", subject: "b", side: "right" },
    ],
  };
  function pose(upper: number): IAutoMovieResolvedBone[] {
    const bones: IAutoMovieResolvedBone[] = [];
    for (const [bone, y] of [["rightUpperArm", RADIUS], ["rightLowerArm", RADIUS - upper],
      ["rightHand", RADIUS - upper - 0.5]] as const)
      bones[Index[bone]] = { bone, localRotation: rotation, worldRotation: rotation, worldPosition: { x: 0, y, z: 0 } };
    return bones;
  }
  const poses = { a: pose(a.upper), b: pose(b.upper) };
  function rig(bones: IAutoMovieResolvedBone[]): IRig {
    return {
      skeleton: { id: "pair", bones: [] }, resolve: () => bones, parents: new Map(),
      sites: new Map([["palmRight", { bone: "rightHand", frame: origin }]]),
      measures: new Map([["forearmRadius", RADIUS]]),
    };
  }
  function actor(id: string): Reader.ISubject {
    return { id, root: { position: { x: 0, y: 0, z: id === "a" ? a.z : b.z }, rotation },
      bones: id === "a" ? poses.a : poses.b, motion: null, placement: null, frames: [], clinical: null, polygon: null,
      velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
  }
  const surface = {
    id: pad.point, kind: "surface" as const, ...size, extent: null,
    frame: { translation: origin.position, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
  const context: IGoalContext = {
    actors: new Set(["a", "b"]), rigs: new Map([["a", rig(poses.a)], ["b", rig(poses.b)]]), base: actor,
    declarations: new Map([[table.id, table]]), driven: new Map(), terminal: 4,
    props: {
      declarations: [table], sites: new Map([[table.id, new Map([[pad.point, origin]])]]),
      participants: new Map([[table.id, { ...table, subject: table.id, affordances: [surface] }]]),
    },
  };
  const pending = new Map<string, Map<string, IGoalTrack>>();
  function bind(performer: string, role: string) {
    const row: Reader.IAction = {
      performer, action: "hold", program: "hold", occurrence: { root: "hold", path: [], iterations: [] },
      role, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: "seated", exitBase: "seated",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: ["start", "set", "turn", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
    };
    const palm = { type: "meeting", meeting, role } as const;
    const elbow = { ...palm, contact: "elbow" } as const;
    const hand = { type: "hand", side: "right", surface: "palm" } as const;
    return prepareBracedMeeting(context, row, {
      side: "right", back: "end",
      brace: { start: "set", end: "release", goal: {
        effector: { type: "elbow", side: "right" }, target: elbow, align: "frame",
      } },
      stages: [
        { type: "goal", start: "set", touch: true, goal: { effector: hand, target: palm, align: "frame" } },
        { type: "goal", start: "turn", end: "release", touch: true, goal: {
          effector: hand, align: "frame", target: { type: "turn", of: palm,
            from: { ...elbow, role: "first" }, to: { ...elbow, role: "second" }, degrees: 30 },
        } },
      ],
    }, pending);
  }
  function pair() {
    const second = bind("b", "second");
    const first = bind("a", "first");
    assert.ok(first.success && second.success);
    return { a: first.value, b: second.value };
  }
  return { table, surface, pending, actor, bind, pair };
}

/** Shoulders 1.5 m apart, so each forearm covers 0.25 m and rises sqrt(3)/4 m. */
function facing() {
  return setup({ width: 1, depth: 0.6 }, { z: -0.75, upper: 0.5 }, { z: 0.75, upper: 0.5 });
}

test("both wrists turn around the same stationary elbow line in either seek order", () => {
  const { actor, pair } = facing();
  const { a, b } = pair();
  for (const [filmSecond, degrees] of [[2, 30], [1, 0], [1.5, 15], [2, 30]] as const) {
    const first = a.arm.at({ filmSecond }, actor("a"));
    const second = b.arm.at({ filmSecond }, actor("b"));
    assert.ok(first.success && first.value && second.success && second.value);
    const angle: number = degrees * Math.PI / 180;
    const rise: number = Math.sqrt(3) / 4;
    const wrist = { x: -rise * Math.sin(angle), y: RADIUS + rise * Math.cos(angle), z: 0 };
    for (const [goal, elbow, z] of [[first.value, a.elbow, -0.25], [second.value, b.elbow, 0.25]] as const) {
      assert.equal(goal.reach, "exact");
      assert.ok(goal.bend);
      assert.ok(vclose(goal.point, wrist, PRECISION));
      assert.ok(vclose(goal.bend, { x: 0, y: RADIUS, z }, PRECISION));
      assert.ok(nclose(V.distance(goal.point, goal.bend), 0.5, PRECISION));
      const pin = elbow.at({ filmSecond });
      assert.ok(pin?.position);
      assert.equal(pin.reach, "exact");
      assert.ok(vclose(pin.position, goal.bend, PRECISION));
    }
  }
});

test("the first hand rises freely over the declared point and the second one holds it", () => {
  const { actor, pair } = facing();
  const { a, b } = pair();
  const held = a.arm.terms!({ filmSecond: 1 })!;
  assert.equal(held.on, null);
  assert.equal(held.free.length, 1);
  const { share, motions } = held.free[0]!;
  assert.equal(share, 1);
  const [raise] = motions;
  // From the elbow line itself up to the forearm standing upright.
  assert.ok(nclose(raise!.least, -Math.sqrt(3) / 4, PRECISION));
  assert.ok(nclose(raise!.most, 0.5 - Math.sqrt(3) / 4, PRECISION));
  const goal = a.arm.at({ filmSecond: 1 }, actor("a"));
  assert.ok(goal.success && goal.value);
  assert.ok(vclose(Q.rotateVector(goal.value.rotation!, raise!.axis), { x: 0, y: 1, z: 0 }, PRECISION));
  assert.deepEqual(b.arm.terms!({ filmSecond: 1 }), { free: [], span: null, on: { performer: "a", bone: "rightHand" } });
  assert.equal(b.arm.terms!({ filmSecond: 0.5 })!.on, null);
  assert.equal(b.arm.terms!({ filmSecond: 5 }), null);
});

test("an elbow stands on its pad with its whole radius and slides only within it", () => {
  // The face ends 0.3 m from its middle, so an elbow centre stays within 0.25 m of it.
  for (const shift of [-0.01, 0, 0.01]) {
    const { table, pair } = facing();
    table.frame.position.z = shift;
    const { a, b } = pair();
    for (const [elbow, z] of [[a.elbow, Math.max(-0.25, shift - 0.25)], [b.elbow, Math.min(0.25, shift + 0.25)]] as const) {
      const pin = elbow.at({ filmSecond: 1 });
      assert.ok(pin?.position);
      assert.ok(vclose(pin.position, { x: 0, y: RADIUS, z }, PRECISION));
      const [across, along] = pin.terms!.free[0]!.motions;
      assert.ok(nclose(across!.least, -0.45, PRECISION) && nclose(across!.most, 0.45, PRECISION));
      assert.ok(nclose(z + along!.least, shift - 0.25, PRECISION) && nclose(z + along!.most, shift + 0.25, PRECISION));
    }
  }
});

test("the hands meet where the lower of two forearms brings them", () => {
  // The shoulder of "a" stands far away, so its forearm leans 45 degrees and rises
  // sqrt(1/8) m. The one of "b" is near and could stand almost upright.
  const { actor, pair } = setup({ width: 1.4, depth: 1.4 }, { z: -0.9, upper: 0.5 }, { z: 0.1, upper: 0.2 });
  const { a, b } = pair();
  const lean: number = Math.sqrt(1 / 8);
  for (const [limb, id, z] of [[a, "a", -lean], [b, "b", lean]] as const) {
    const goal = limb.arm.at({ filmSecond: 1 }, actor(id));
    assert.ok(goal.success && goal.value);
    assert.ok(vclose(goal.value.point, { x: 0, y: RADIUS + lean, z: 0 }, PRECISION));
    assert.ok(vclose(goal.value.bend, { x: 0, y: RADIUS, z }, PRECISION));
  }
});

test("a face without width and a performer on both sides are refused", () => {
  const { surface, pending, bind } = facing();
  surface.width = 0;
  assert.ok(!bind("a", "first").success);
  assert.equal(pending.size, 0);
  surface.width = 1;
  assert.ok(bind("b", "second").success);
  assert.ok(!bind("b", "second").success);
  assert.ok(bind("a", "first").success);
  assert.equal(pending.size, 0);
});
