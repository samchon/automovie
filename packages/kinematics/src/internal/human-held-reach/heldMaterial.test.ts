import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanEffectorHeld as Held,
  IAutoMovieMotionHumanReachGoalStage as Stage,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { prepareTraceStage } from "../human-goals/prepareTraceStage";
import { prepareHandStage } from "../human-goals/prepareHandStage";
import { initialCustody } from "../performance/initialCustody";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import { prepareHeldAim } from "./prepareHeldAim";
import { heldMaterial } from "./heldMaterial";
import { prepareAxisWrist } from "./prepareAxisWrist";
import { selectAxisWrist } from "./selectAxisWrist";

const zero: Vector = { x: 0, y: 0, z: 0 };
const up: Vector = { ...zero, y: 1 };
const forward: Vector = { ...zero, z: 1 };
const origin: Frame = { position: zero, rotation: { ...zero, w: 1 } };
const socket: Frame = { position: { ...zero, x: 0.5 }, rotation: { ...up, w: 0 } };
const handle: Frame = { position: { ...zero, x: 1 }, rotation: { ...forward, w: 0 } };
const edge: Frame = {
  position: { x: 1, y: 2, z: 1 },
  rotation: { ...zero, x: Math.SQRT1_2, w: Math.SQRT1_2 },
};
const axis: NonNullable<Held["axis"]> = { from: "grip", to: "point", edge: "edge" };
const tool: Held = { type: "held", prop: "tool" };
const row: Reader.IAction = {
  performer: "actor", action: "present", program: "tool", role: null, overlay: null,
  occurrence: { root: "present", path: [], iterations: [] }, interval: { start: 0, end: 3 },
  entry: 0, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
  instants: [{ name: "arrival", filmSecond: 1 }], events: [], decisive: null, requested: undefined,
};
// Roundoff in metre-scale frame products, Drake a09e1934 math/test/rigid_transform_test.cc:462-472.
const precision: number = 32 * Number.EPSILON;

test("a free shaft selects its roll once and preserves the working point and direction on seeks", () => {
  const material = { ...origin, position: { ...zero, x: 0.2 } };
  const first = prepareAxisWrist(material, origin);
  let fits = 0;
  const select = selectAxisWrist(material, origin, first, origin, (wrist) => {
    ++fits;
    return wrist.position.y < -0.1;
  });
  assert.ok(select);
  assert.equal(fits, 2);
  for (const turn of [75, -15, 0, 75]) {
    const at = { position: up, rotation: Q.prepareAxisAngle(up)(turn) };
    const posed = Rigid.prepareCompose(select(at))(material);
    assert.ok(vclose(posed.position, at.position, precision));
    assert.ok(vclose(Q.rotateVector(posed.rotation, forward), Q.rotateVector(at.rotation, forward), precision));
  }
  assert.equal(fits, 2);
  assert.equal(selectAxisWrist(material, origin, first, origin, () => false), undefined);
});

function context(): IGoalContext {
  const rigs: Rigs = new Map([["actor", {
    parents: new Map([["rightHand", null]]), sites: new Map([["gripRight", { bone: "rightHand", frame: socket }]]),
  }]]);
  const props: IRetainedProps = {
    declarations: [{ id: "tool", frame: origin, points: {}, held: { subject: "actor", side: "right", site: "grip" } }],
    sites: new Map([["tool", new Map([
      ["grip", handle], ["point", { ...origin, position: { x: 1, y: 4, z: 0 } }], ["edge", edge],
    ])]]),
  };
  const result = initialCustody(props, rigs, row.interval);
  assert.ok(result.success);
  return {
    rigs, props, custody: result.value, terminal: row.interval.end, actors: new Set(["actor"]),
    declarations: new Map([["tool", props.declarations[0]!]]), driven: new Map(), base: () => undefined,
  };
}

function stage(effector: Held): Stage<string> {
  return { type: "goal", start: "arrival", goal: { effector, target: { type: "world", transform: origin } } };
}

test("the entered socket and inverse handle place the prop origin and a rotated material site", () => {
  const ctx: IGoalContext = context();
  const root = heldMaterial(ctx, row, "right", stage(tool), 1, 2);
  const face = heldMaterial(ctx, row, "right", stage({ ...tool, site: "edge" }), 1, 2);
  assert.ok(root.success && face.success);
  // A half turn about Y after the handle's half turn about Z flips Y and Z.
  assert.ok(vclose(root.value.position, { ...zero, x: -0.5 }, precision));
  assert.ok(vclose(Q.rotateVector(root.value.rotation, up), { ...zero, y: -1 }, precision));
  assert.ok(vclose(face.value.position, { x: 0.5, y: -2, z: -1 }, precision));
  assert.ok(vclose(Q.rotateVector(face.value.rotation, up), { ...zero, z: -1 }, precision));
});

test("axis shares select the grip, interior and tip independently of the edge and named site", () => {
  const ctx: IGoalContext = context();
  for (const [along, y] of [[0, 0], [0.25, -1], [1, -4]] as const) {
    const result = heldMaterial(ctx, row, "right", stage({ ...tool, site: "edge", axis, along }), 1, 2);
    assert.ok(result.success);
    assert.ok(vclose(result.value.position, { x: 0.5, y, z: 0 }, precision));
    assert.ok(vclose(Q.rotateVector(result.value.rotation, forward), { ...zero, y: -1 }, precision));
    assert.ok(vclose(Q.rotateVector(result.value.rotation, up), { ...zero, z: -1 }, precision));
  }
  const named = heldMaterial(ctx, row, "right", stage({ ...tool, axis, site: "edge" }), 1, 2);
  assert.ok(named.success);
  assert.ok(vclose(named.value.position, { x: 0.5, y: -2, z: -1 }, precision));
});

test("the hand stage places the offset contact and opposes only the edge normal for contact", () => {
  const ctx: IGoalContext = context();
  const request: Stage<string> = stage({ ...tool, axis, along: 0.25 });
  for (const align of ["frame", "contact"] as const) {
    const result = prepareHandStage(ctx, new Map(), row, "right", {
      ...request, goal: { ...request.goal, align, offset: { ...origin, position: up } },
    }, 1, 2, 0);
    assert.ok(result.success && result.value.fixed && result.value.contact);
    const wrist: Frame = result.value.fixed;
    assert.ok(vclose(Rigid.preparePoint(wrist)(result.value.contact), up, precision));
    assert.ok(vclose(Q.rotateVector(wrist.rotation, { ...zero, y: -1 }), forward, precision));
    assert.ok(vclose(Q.rotateVector(wrist.rotation, { ...zero, z: -1 }),
      { ...zero, y: align === "frame" ? 1 : -1 }, precision));
  }
});

test("an inclined shaft transports the entered grasp through the path normal, independent of target roll", () => {
  const via = { ...zero, y: -1 };
  const entry = { ...origin, rotation: Q.prepareAxisAngle(up)(90) };
  const axis = Q.prepareAxisAngle({ ...zero, x: 1 })(120);
  const normal = prepareAxisWrist(origin, entry, via);
  const vertical = Q.prepareAxisAngle(forward)(-90);
  const tilt = Q.prepareAxisAngle({ ...zero, x: 1 })(30);
  const expected = Q.multiply(tilt, Q.multiply(vertical, entry.rotation));
  for (const roll of [0, 90, -180]) {
    const rotation = Q.multiply(axis, Q.prepareAxisAngle(forward)(roll));
    const wrist = normal({ position: socket.position, rotation });
    assert.ok(vclose(wrist.position, socket.position, precision));
    for (const basis of [up, forward])
      assert.ok(vclose(Q.rotateVector(wrist.rotation, basis), Q.rotateVector(expected, basis), precision));
  }
});

test("a free shaft swings from the entered wrist independently of goal roll and read order", () => {
  const request: Stage<string> = stage({ ...tool, axis: { from: "grip", to: "point" }, along: 1 });
  const result = heldMaterial(context(), row, "right", request, 1, 2);
  assert.ok(result.success);
  const read = prepareAxisWrist(result.value, socket);
  for (const goal of [origin, handle, origin]) {
    const wrist: Frame = read(goal);
    assert.ok(vclose(Rigid.preparePoint(wrist)(result.value.position), goal.position, precision));
    assert.ok(vclose(Q.rotateVector(wrist.rotation, { ...zero, y: -1 }), forward, precision));
    assert.ok(vclose(Q.rotateVector(wrist.rotation, { ...zero, x: 1 }), { ...zero, x: -1 }, precision));
  }
});

test("a live target reads the prepared grip once and follows a moving root in either order", () => {
  const ctx: IGoalContext = context();
  const hold: Reader.ICustody = ctx.custody![0]!;
  let reads: number = 0;
  const counted: Reader.ICustody = {
    ...hold,
    get frame(): Frame {
      ++reads;
      return hold.frame;
    },
  };
  const result = prepareHandStage({ ...ctx, custody: [counted] }, new Map(), row, "right", {
    type: "goal", start: "arrival",
    goal: { effector: { ...tool, site: "edge" }, target: { type: "root" }, track: "live" },
  }, 1, 2, 0);
  assert.ok(result.success && result.value.contact);
  for (const filmSecond of [1.75, 1, 1.5, 1.75]) {
    const root: Frame = { position: { ...zero, x: filmSecond }, rotation: socket.rotation };
    const owner: Reader.ISubject = {
      id: "actor", root, bones: null, motion: null, placement: null, frames: [], clinical: null, polygon: null,
      velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
    };
    const wrist = result.value.wrist({ filmSecond }, owner);
    assert.ok(wrist.success);
    assert.ok(vclose(Rigid.preparePoint(wrist.value)(result.value.contact), root.position, precision));
    assert.ok(vclose(Q.rotateVector(wrist.value.rotation, { ...zero, z: -1 }), up, precision));
  }
  assert.equal(reads, 1);
});

test("custody covers a static pose, the left release limit and the next hand's opening instant", () => {
  const ctx: IGoalContext = context();
  const hold: Reader.ICustody = ctx.custody![0]!;
  const before: Reader.ICustody = { ...hold, interval: { start: 0, end: 2 } };
  const after: Reader.ICustody = { ...hold, interval: { start: 2, end: 3 }, carrier: "partner" };
  const transition: IGoalContext = { ...ctx, custody: [after, before] };
  assert.ok(heldMaterial(transition, row, "right", stage(tool), 1, 2).success);
  assert.ok(!heldMaterial(transition, row, "right", stage(tool), 2, 2).success);
  assert.ok(!heldMaterial(transition, row, "right", stage(tool), 1, 3).success);
  const acquired: Reader.ICustody = { ...after, carrier: row.performer, frame: origin };
  const changed = heldMaterial({ ...ctx, custody: [before, acquired] }, row, "right", stage(tool), 2, 2);
  assert.ok(changed.success && vclose(changed.value.position, socket.position, precision));
  assert.ok(heldMaterial(ctx, row, "right", stage(tool), 3, 3).success);
  const still: Reader.ICustody = { ...hold, interval: { start: 0, end: 0 } };
  assert.ok(heldMaterial({ ...ctx, terminal: 0, custody: [still] }, row, "right", stage(tool), 0, 0).success);
  assert.ok(!heldMaterial({ ...ctx, custody: [still] }, row, "right", stage(tool), 0, 0).success);
});

test("refuse overflow in a shaft difference or a composed wrist offset", () => {
  const ctx: IGoalContext = context();
  const far: Frame = { ...origin, position: { ...zero, x: Number.MAX_VALUE } };
  const props: IRetainedProps = { ...ctx.props, sites: new Map([["tool", new Map([
    ["near", { ...origin, position: { ...zero, x: -Number.MAX_VALUE } }], ["far", far],
  ])]]) };
  const hold: Reader.ICustody = { ...ctx.custody![0]!, frame: far };
  for (const effector of [{ ...tool, axis: { from: "near", to: "far" } }, { ...tool, site: "far" }]) {
    const result = heldMaterial({ ...ctx, props, custody: [hold] }, row, "right", stage(effector), 1, 2);
    assert.ok(!result.success && result.errors[0]?.kind === "range");
  }
});

test("a prop declaration cannot replace an absent, changing or mismatched held frame", () => {
  const ctx: IGoalContext = context();
  const hold: Reader.ICustody = ctx.custody![0]!;
  const refused: readonly (readonly Reader.ICustody[])[] = [
    [], [{ ...hold, carrier: "partner" }], [{ ...hold, site: "rightHand" }], [{ ...hold, bone: "leftHand" }],
    [{ ...hold, prop: "other" }], [{ ...hold, interval: { start: 1, end: 1.5 } }],
    [{ ...hold, interval: { start: 1.5, end: 2 } }],
  ];
  for (const custody of refused) {
    const result = heldMaterial({ ...ctx, custody }, row, "right", stage(tool), 1, 2);
    assert.ok(!result.success && result.errors[0]?.kind === "reference");
  }
  const duplicate = heldMaterial({ ...ctx, custody: [hold, hold] }, row, "right", stage(tool), 1, 2);
  assert.ok(!duplicate.success && duplicate.errors[0]?.kind === "conflict");
  const moving = heldMaterial({ ...ctx, custody: [{ ...hold, moving: true }] }, row, "right", stage(tool), 1, 2);
  assert.ok(!moving.success && moving.errors[0]?.kind === "service");
  assert.ok(!heldMaterial({ ...ctx, rigs: new Map() }, row, "right", stage(tool), 1, 2).success);
  assert.ok(!heldMaterial(ctx, row, "left", stage(tool), 1, 2).success);
});

test("refuse missing frames, invalid shares and shaft directions that cannot match the edge", () => {
  const ctx: IGoalContext = context();
  for (const effector of [
    { ...tool, site: "missing" }, { ...tool, axis: { ...axis, to: "missing" } },
    { ...tool, axis: { ...axis, from: "missing" } }, { ...tool, axis: { ...axis, edge: "missing" } },
  ]) {
    const result = heldMaterial(ctx, row, "right", stage(effector), 1, 2);
    assert.ok(!result.success && result.errors[0]?.kind === "reference");
  }
  for (const effector of [
    { ...tool, along: 0 }, { ...tool, axis, along: -1 }, { ...tool, axis, along: 2 },
    { ...tool, axis: { ...axis, to: "grip" } }, { ...tool, axis: { ...axis, edge: "point" } },
    { ...tool, axis: { ...axis, to: "edge" } },
  ]) {
    const result = heldMaterial(ctx, row, "right", stage(effector), 1, 2);
    assert.ok(!result.success && result.errors[0]?.kind === "range");
  }
});

test("a repeated twist fixes the working face and a pivot fixes the wrist on arbitrary seeks", () => {
  const owner: Reader.ISubject = {
    id: "actor", root: origin, bones: null, motion: null, placement: null, frames: [], clinical: null, polygon: null,
    velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
  const ctx = context();
  const hold = ctx.custody![0]!;
  const effector = { ...tool, site: "edge" };
  const setup = stage(effector);
  const count = 2 ** 20;
  for (const stroke of [
    { type: "twist", effector, angle: 90 },
    { type: "pivot", goal: setup.goal.target, about: "wrist", angle: 90 },
  ] as const) {
    let reads = 0;
    const result = prepareTraceStage({ ...ctx, custody: [{ ...hold,
      get frame() { ++reads; return hold.frame; },
    }] }, new Map(), row, "right", {
      type: "stroke", start: "arrival", end: "end", stroke, effector, count,
    }, 1, 2, 0, origin, false, owner, setup);
    assert.ok(result.success && result.value.independent && result.value.material);
    const sample = result.value.independent;
    const first = sample({ filmSecond: 1 });
    assert.ok(first.success);
    for (const filmSecond of [2, 1.5 + 0.5 / count, 1, 1 + 0.5 / count]) {
      const wrist = sample({ filmSecond });
      assert.ok(wrist.success);
      if (filmSecond === 1 || filmSecond === 2) assert.deepEqual(wrist.value, first.value);
      else {
        const face = Rigid.prepareCompose(wrist.value)(result.value.material);
        if (stroke.type === "twist") {
          assert.ok(vclose(face.position, zero, precision));
          assert.ok(vclose(Q.rotateVector(face.rotation, forward), { ...zero, x: 1 }, precision));
        } else {
          assert.deepEqual(wrist.value.position, first.value.position);
          assert.ok(face.position.y < 0);
        }
      }
    }
    assert.equal(reads, 1);
  }
});

test("a held sight points from its offset origin without sliding the other contact", () => {
  const owner: Reader.ISubject = {
    id: "actor", root: origin, bones: null, motion: null, placement: null, frames: [], clinical: null, polygon: null,
    velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
  const ctx = context();
  const times = new Map([["start", 0], ["arrival", 1], ["release", 2], ["end", 3]]);
  const base = prepareHandStage(ctx, new Map(), row, "right", stage(tool), 1, 2, 0);
  assert.ok(base.success && base.value.material);
  const sight = { ...tool, site: "edge" };
  const lens = heldMaterial(ctx, row, "right", stage(sight), 0, 3);
  assert.ok(lens.success);
  for (const position of [{ ...zero, x: 5 }, { ...zero, z: 5 }, forward]) {
    const aim = prepareHeldAim(ctx, row, "right", {
      start: "start", end: "end", rise: { start: "start", end: "arrival" },
      fall: { start: "release", end: "end" }, root: "rightHand", effector: sight, axis: up,
      target: { type: "world", transform: { ...origin, position } },
    }, stage(tool), base.value, 0, 3, times);
    if (position === forward) {
      assert.ok(!aim.success);
      continue;
    }
    assert.ok(aim.success && aim.value.fixed);
    for (const filmSecond of [1.75, 1, 2, 1.75]) {
      const wrist = aim.value.wrist({ filmSecond }, owner);
      assert.ok(wrist.success);
      assert.equal(wrist.value, aim.value.fixed);
      const compose = Rigid.prepareCompose(wrist.value);
      assert.ok(vclose(compose(base.value.material).position, zero, precision));
      const ray = compose(lens.value);
      const distance = Math.hypot(position.x - ray.position.x, position.y - ray.position.y, position.z - ray.position.z);
      assert.ok(vclose(Rigid.preparePoint(ray)({ ...zero, y: distance }), position, precision));
    }
  }
});
