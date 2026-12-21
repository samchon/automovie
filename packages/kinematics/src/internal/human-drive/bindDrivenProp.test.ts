import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelProducts as Model,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { expandCycle } from "../human-cycles/expandCycle";
import { preparePhaseClock } from "../phase-clock/preparePhaseClock";
import { bindDrivenProp } from "./bindDrivenProp";
import type { IDriveInput } from "./IDriveInput";
import type { IDriveModel } from "./IDriveModel";

const frame: Frame = { position: { x: 2, y: 3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const crank: Model.IJoint = {
  id: "ropeTurn", kind: "crank", parent: null, rest: Transform.identity(), parts: ["cord"],
  axes: [{ channel: "travel", unit: "deg", range: null, direction: { x: 1, y: 0, z: 0 } }],
};
const cord: IAutoMoviePhysicalShape = {
  id: "cord", kind: "sphere", material: "cord", radius: 0.25,
  transform: { ...frame, position: { x: 0, y: 1.75, z: 0 } },
};
const rope: IDriveModel = {
  joints: [crank], affordances: [], solids: { cord: [cord] },
  validate: () => [], site: () => undefined, frames: () => undefined,
};
const prop = { id: "rope", frame, points: {} };

function action(start: number, end: number, instants: Reader.IAction["instants"]): Reader.IAction {
  return {
    performer: "a", action: "turn", program: "skip", occurrence: { root: "turn", path: [], iterations: [] },
    role: null, overlay: null, entry: start, interval: { start, end }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [], instants,
  };
}

function move(start: number, end: number, travel: number | "rest", cut: number = end): IDriveInput {
  return {
    row: action(start, cut, [{ name: "start", filmSecond: start }, { name: "end", filmSecond: end }]),
    path: [], keys: [{ time: "start", travel: 0 }, { time: "end", travel }],
  };
}

test("three indexed rope turns keep one unwrapped coordinate for the moving site and the whole cord", () => {
  const repeated: ReturnType<typeof expandCycle> = expandCycle({ phases: [
    { name: "ready", length: 1 }, { name: "turn", length: 1 }, { name: "under", length: 1 },
  ] }, [{ type: "drive", props: {
    prop: "rope", articulation: "ropeTurn", advance: 360, keys: [
      { time: "turn", travel: 0, firstStop: true }, { time: "under", travel: 180 },
      { time: "end", travel: 360, stop: true },
    ],
  } }], { first: "turn", last: "under", count: 3, boundary: "next" });
  assert.ok(repeated.success);
  const clock: ReturnType<typeof preparePhaseClock> = preparePhaseClock(repeated.value.sequence, { start: 0 });
  assert.ok(clock.success);
  const part = repeated.value.parts[0]!;
  assert.ok(part.type === "drive");
  const row: Reader.IAction = action(0, clock.value.seconds, clock.value.instants);
  let validations: number = 0;
  const coordinates: number[] = [];
  const rotate = Q.prepareAxisAngle(crank.axes[0]!.direction);
  const model: IDriveModel = {
    ...rope,
    validate() { ++validations; return []; },
    site(id, state, root) {
      if (id !== "cordTop") return undefined;
      coordinates.push(state.ropeTurn![0]!);
      const rotation = rotate(state.ropeTurn![0]!);
      return Rigid.prepareCompose(root)({ rotation, position: Q.rotateVector(rotation, { x: 0, y: 2, z: 0 }) });
    },
  };
  const result: ReturnType<typeof bindDrivenProp> = bindDrivenProp(prop, model,
    new Map([["ropeTurn", [{ row, keys: part.props.keys, path: [] }]]]));
  assert.ok(result.success);
  const prepared: number = validations;
  for (const [second, degrees] of [[7, 1080], [0, 0], [4, 540], [6, 900], [1.5, 67.5], [3, 360], [4, 540]] as const) {
    assert.ok(nclose(result.value.travels(second).ropeTurn!, degrees, 0));
    const root: Frame = { ...frame, position: { ...frame.position, x: second } };
    const site: Frame | undefined = result.value.site("cordTop", second, root);
    assert.ok(site);
    // Allow trigonometric roundoff through three full rotations and world placement.
    if (degrees % 180 === 0) assert.ok(vclose(site.position,
      { x: second, y: degrees % 360 === 0 ? 5 : 1, z: 0 }, 32 * Number.EPSILON));
    assert.ok(nclose(coordinates.at(-1)!, degrees, 0));
  }
  assert.equal(result.value.site("absent", 2, frame), undefined);
  assert.equal(result.value.bound({ start: 0, end: 1 }), 0);
  // In the middle turn the outermost point covers a circle of radius 2 m in 2 s.
  const bound: number | null = result.value.bound({ start: 3, end: 5 });
  assert.ok(bound !== null && bound >= 2 * Math.PI);
  assert.equal(validations, prepared);
});

test("an interrupted turn holds the cut coordinate and the next drive enters from it", () => {
  const result: ReturnType<typeof bindDrivenProp> = bindDrivenProp(prop, rope, new Map([["ropeTurn", [
    move(0, 2, 360, 1), move(2, 3, 90), move(3, 5, "rest"),
  ]]]));
  assert.ok(result.success);
  for (const [second, angle] of [[1, 180], [1.75, 180], [3, 270], [4, 135], [5, 0]] as const)
    assert.ok(nclose(result.value.travels(second).ropeTurn!, angle, 0));
  assert.equal(result.value.bound({ start: 1, end: 2 }), 0);
  // A stopped cubic covering a turn in two seconds reaches 270 degrees/s.
  assert.ok(result.value.bound({ start: 0, end: 1 })! >= 3 * Math.PI);
});

test("a translating pedal on a turning arm inherits the pivot velocity up to the cut", () => {
  const slide: Model.IJoint = {
    id: "slide", kind: "slider", parent: crank.id, parts: [],
    rest: Transform.of({ x: 0, y: 1, z: 0 }, frame.rotation),
    axes: [{ channel: "travel", unit: "m", range: [0, 2], direction: { x: 0, y: 1, z: 0 } }],
  };
  const turn = Q.prepareAxisAngle(crank.axes[0]!.direction);
  let batches: number = 0;
  const model: IDriveModel = {
    ...rope, joints: [crank, slide],
    affordances: [
      { id: crank.id, kind: "crank", frame: Transform.identity(), extent: null },
      { id: slide.id, kind: "slider", frame: slide.rest, extent: null, rides: crank.id },
      { id: "pedal", kind: "surface", frame: slide.rest, extent: null, rides: slide.id },
    ],
    frames(ids, state, root) {
      ++batches;
      const rotation = turn(state.ropeTurn![0]!);
      const arm = Rigid.prepareCompose({ position: root.position, rotation });
      return { state, frames: ids.map((id) => id === crank.id ? root :
        arm({ position: { x: 0, y: id === slide.id ? 1 : 1 + state.slide![0]!, z: 0 }, rotation: frame.rotation })) };
    },
  };
  const result = bindDrivenProp(prop, model, new Map([
    [crank.id, [move(0, 2, 180, 1)]], [slide.id, [move(0, 2, 2, 1)]],
  ]));
  assert.ok(result.success);
  const read = result.value.station("pedal");
  assert.ok(read);
  // At a quarter turn the arm points along +Z and extends at 1.5 m/s.
  // Its two-metre lever sweeps toward -Y. Allow roundoff in the rotation.
  const incoming = read({ filmSecond: 1, side: "left" });
  assert.ok(incoming?.velocity && incoming.angularVelocity);
  assert.ok(vclose(incoming.root.position, { x: 2, y: 3, z: 2 }, 16 * Number.EPSILON));
  assert.ok(vclose(incoming.velocity, { x: 0, y: -1.5 * Math.PI, z: 1.5 }, 16 * Number.EPSILON));
  assert.ok(nclose(incoming.angularVelocity.x, 0.75 * Math.PI, 4 * Number.EPSILON));
  assert.equal(read({ filmSecond: 1 })?.velocity, null);
  assert.equal(read({ filmSecond: 1 })?.angularVelocity, null);
  assert.equal(read({ filmSecond: 1, side: "right" })?.velocity?.y, 0);
  assert.equal(read({ filmSecond: 0 })?.angularVelocity?.x, 0);
  assert.equal(read({ filmSecond: 1, side: "left" })?.velocity?.y, incoming.velocity.y);
  assert.equal(batches, 6);
});

test("a transmission reversal changes the angular rate without moving a coaxial station", () => {
  const follower: Model.IJoint = { ...crank, id: "follower", parts: [] };
  const model: IDriveModel = {
    ...rope, joints: [crank, follower],
    affordances: [
      { id: follower.id, kind: "crank", frame: Transform.identity(), extent: null,
        follows: { type: "table", id: crank.id, table: [
          { leader: 0, follower: 0 }, { leader: 45, follower: 90 }, { leader: 90, follower: 0 },
        ] } },
      { id: "hub", kind: "surface", frame: Transform.identity(), extent: null, rides: follower.id },
    ],
    frames(ids, state, root) { return { state, frames: ids.map(() => root) }; },
  };
  const result = bindDrivenProp(prop, model, new Map([[crank.id, [move(0, 1, 90)]]]));
  assert.ok(result.success);
  const read = result.value.station("hub");
  assert.ok(read);
  const knot = read({ filmSecond: 0.5 });
  assert.equal(knot?.angularVelocity, null);
  assert.equal(knot?.velocity?.y, 0);
  for (const side of ["left", "right"] as const) {
    const spin = read({ filmSecond: 0.5, side })?.angularVelocity;
    assert.ok(spin);
    // Allow degree-to-radian conversion of the 270 degree/s extremum.
    assert.ok(nclose(spin.x, (side === "left" ? 1.5 : -1.5) * Math.PI, 4 * Number.EPSILON));
  }
});

test("uneven pass times preserve monotonicity and explicit stops and reversals have zero tangent", () => {
  const row: Reader.IAction = action(0, 3, [
    { name: "a", filmSecond: 0 }, { name: "b", filmSecond: 1 }, { name: "c", filmSecond: 3 },
  ]);
  for (const [travel, stop, midpoint] of [[5, false, 19 / 56], [5, true, 0.5], [-1, false, 0.5]] as const) {
    const input: IDriveInput = { row, path: [], keys: [
      { time: "a", travel: 0 }, { time: "b", travel: 1, stop }, { time: "c", travel },
    ] };
    const result: ReturnType<typeof bindDrivenProp> = bindDrivenProp(prop, rope, new Map([["ropeTurn", [input]]]));
    assert.ok(result.success);
    // The pass tangent is 9/7 degrees/s. Allow rounding of the rational and the cubic basis.
    assert.ok(nclose(result.value.travels(0.5).ropeTurn!, midpoint, 4 * Number.EPSILON));
    let previous: number = 0;
    for (const second of [0.25, 0.5, 0.75, 1]) {
      const value: number = result.value.travels(second).ropeTurn!;
      assert.ok(previous < value && value <= 1);
      previous = value;
    }
  }
});

test("a moving child contributes its own rate, its entire slide and its parent offset", () => {
  const slide: Model.IJoint = {
    id: "slide", kind: "slider", parent: crank.id, parts: ["cord"],
    rest: Transform.of({ x: 0, y: 1, z: 0 }, frame.rotation),
    axes: [{ channel: "travel", unit: "m", range: [0, 3], direction: { x: 0, y: 1, z: 0 } }],
  };
  const model: IDriveModel = { ...rope, joints: [{ ...crank, parts: [] }, slide] };
  const inputs: Map<string, IDriveInput[]> = new Map([
    ["slide", [move(0, 1, 3)]], ["ropeTurn", [move(1, 2, 180)]],
  ]);
  const result: ReturnType<typeof bindDrivenProp> = bindDrivenProp(prop, model, inputs);
  assert.ok(result.success);
  assert.ok(result.value.bound({ start: 0, end: 1 })! >= 4.5);
  // At full extension the outer radius is five metres and the mid-turn rate is 1.5 pi rad/s.
  assert.ok(result.value.bound({ start: 1, end: 2 })! >= 7.5 * Math.PI);
  const missing: ReturnType<typeof bindDrivenProp> = bindDrivenProp(prop, { ...model, solids: {} }, inputs);
  assert.ok(missing.success && missing.value.bound({ start: 1, end: 2 }) === null);
});

test("a geared or tabulated follower moves even when its driver has no geometry", () => {
  const follower: Model.IJoint = { ...crank, id: "output" };
  const transmissions: IAutoMovieAffordanceCoupling[] = [
    { type: "ratio", id: "ropeTurn", ratio: -4 },
    { type: "table", id: "ropeTurn", table: [
      { leader: 0, follower: 0 }, { leader: 90, follower: 360 }, { leader: 180, follower: 0 },
    ] },
  ];
  for (const follows of transmissions) {
    const model: IDriveModel = {
      ...rope, joints: [{ ...crank, parts: [] }, follower],
      affordances: [{ id: "output", kind: "crank", frame: Transform.identity(), extent: null, follows }],
    };
    const result: ReturnType<typeof bindDrivenProp> = bindDrivenProp(prop, model,
      new Map([["ropeTurn", [move(0, 1, 180)]]]));
    assert.ok(result.success);
    // At the midpoint both one-sided speeds of the outermost material point are 12 pi m/s.
    assert.ok(result.value.bound({ start: 0, end: 1 })! >= 12 * Math.PI);
    assert.equal(Object.hasOwn(result.value.travels(0.5), "output"), false);
  }
});

test("unresolved instants, an entry jump, overlap and excess travel identify their own inputs", () => {
  const bounded: Model.IJoint = { ...crank, axes: [{ ...crank.axes[0]!, range: [0, 180] }] };
  const first: IDriveInput = move(0, 2, 180);
  const result: ReturnType<typeof bindDrivenProp> = bindDrivenProp(prop, { ...rope, joints: [bounded] },
    new Map([["ropeTurn", [{ ...first, keys: [
      { time: "start", travel: 1 }, { time: "absent", travel: 181 },
    ] }, move(1, 3, 90)]]]));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [
    ["conflict", ["keys", 0, "travel"]], ["reference", ["keys", 1, "time"]],
    ["range", ["keys", 1, "travel"]], ["conflict", []],
  ]);
});

test("independent writers and unrepresentable rates cannot publish a pose", () => {
  const mixed: ReturnType<typeof bindDrivenProp> = bindDrivenProp({
    ...prop, tracks: [{ articulation: "ropeTurn", start: 0, travel: { performer: "a", action: "turn", output: "rate" } }],
  }, rope, new Map([["ropeTurn", [move(0, 1, 90)]]]));
  assert.ok(!mixed.success && mixed.errors[0]!.kind === "conflict");
  const overflow: ReturnType<typeof bindDrivenProp> = bindDrivenProp(prop, rope,
    new Map([["ropeTurn", [move(0, Number.MIN_VALUE, 360)]]]));
  assert.ok(!overflow.success && overflow.errors[0]!.kind === "range");
});

test("sequential drives sharing one composite action row compose cleanly while overlapping keys conflict", () => {
  const row = action(0.5, 7.7, [
    { name: "draw", filmSecond: 4.0 },
    { name: "drawn", filmSecond: 5.0 },
    { name: "release", filmSecond: 5.5 },
    { name: "follow", filmSecond: 5.8 },
  ]);
  const sequential = bindDrivenProp(prop, rope, new Map([["ropeTurn", [
    { row, path: ["draw"], keys: [{ time: "draw", travel: 0 }, { time: "drawn", travel: 180 }] },
    { row, path: ["loose"], keys: [{ time: "release", travel: 0 }, { time: "follow", travel: "rest" }] },
  ]]]));
  assert.ok(sequential.success);
  assert.ok(nclose(sequential.value.travels(5.25).ropeTurn!, 180, 1e-6));
  assert.ok(nclose(sequential.value.travels(6.0).ropeTurn!, 0, 1e-6));

  const overlapping = bindDrivenProp(prop, rope, new Map([["ropeTurn", [
    { row, path: ["draw"], keys: [{ time: "draw", travel: 0 }, { time: "release", travel: 180 }] },
    { row, path: ["loose"], keys: [{ time: "drawn", travel: 0 }, { time: "follow", travel: "rest" }] },
  ]]]));
  assert.ok(!overlapping.success && overlapping.errors[0]!.kind === "conflict");
});
