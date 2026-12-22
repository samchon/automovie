import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts as Model,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IDriveModel } from "../human-drive/IDriveModel";
import { bindDrivenProp } from "../human-drive/bindDrivenProp";
import { prepareDriveTrack } from "../human-drive/prepareDriveTrack";
import { bindGripMechanism } from "./bindGripMechanism";
import { bindHeldDrive } from "./bindHeldDrive";

const row: Reader.IAction = {
  performer: "a", action: "work", program: "drive", occurrence: { root: "work", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, decisive: null, events: [],
  instants: ["start", "held", "middle", "turned", "end"].map((name, filmSecond) => ({ name, filmSecond })),
};
const frame = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const hinge: Model.IJoint = {
  id: "leaf", kind: "hinge", parent: null, rest: Transform.identity(), parts: [],
  axes: [{ channel: "travel", unit: "deg", range: [0, 180], direction: { x: 0, y: 1, z: 0 } }],
};
const book: IDriveModel = {
  joints: [hinge], affordances: [
    { id: "edge", kind: "handle", grip: "precision", aperture: 0.001, symmetry: "none",
      frame: Transform.identity(), extent: null, rides: "leaf" },
  ], solids: null, validate: () => [], site: () => undefined, frames: () => undefined,
};
const swing = {
  target: { type: "site", entity: "book", site: "edge" },
  effector: { type: "hand", side: "right", surface: "grip" },
  mechanism: { type: "swing", angle: 150, toward: "hinge" },
  time: "held", holdEnd: "turned", release: "turned", end: "end",
} as const;

test("the pad drives the joint it rides and returns to its entered coordinate", () => {
  const props = { prop: "book", side: "right", by: { digit: "index", site: "edge" },
    start: "start", time: "held", holdEnd: "turned", end: "end" } as const;
  const drive = bindHeldDrive(book, row, props, []);
  assert.ok(drive.success);
  assert.equal(drive.value.articulation, "leaf");
  const track = prepareDriveTrack([drive.value.input], hinge.axes[0]!, 10);
  assert.ok(track.success);
  assert.deepEqual([0, 0.5, 1, 2, 3, 3.5, 4].map(track.value.at), [10, 95, 180, 180, 180, 95, 10]);
  const touch = bindHeldDrive(book, row, { ...props, holdEnd: "held" }, []);
  assert.ok(touch.success);
  assert.equal(touch.value.input.keys.length, 3);
  assert.equal(bindHeldDrive(book, row, { ...props, holdEnd: "start" }, []).success, false);
  assert.equal(bindHeldDrive({ ...book, joints: [] }, row, props, []).success, false);
});

test("cutting a turning page preserves its achieved angle and incoming rate", () => {
  const result = bindGripMechanism(book, { ...row, interval: { start: 0, end: 2 } }, swing, []);
  assert.ok(result.success);
  const track = prepareDriveTrack([result.value.input], hinge.axes[0]!, 10);
  assert.ok(track.success);
  // The symmetric two-second stroke covers half its 150 degrees at the cut.
  // Its quintic has a peak rate of 15/8 times the mean (Flash and Hogan).
  assert.equal(track.value.at(3), 85);
  assert.equal(track.value.at(0), 10);
  assert.equal(track.value.sample(2).left, 140.625);
  assert.equal(track.value.sample(2).right, 0);
  assert.ok(track.value.speed(row.interval) >= 140.625);
  assert.equal(track.value.at(1.5), 25.52734375);
  assert.equal(track.value.at(2), 85);
});

test("a handle riding a crank swings in both directions without adding a second offset", () => {
  const model: IDriveModel = { ...book, joints: [{ ...hinge, kind: "crank" }] };
  for (const angle of [150, -150]) {
    const bound = bindGripMechanism(model, row, {
      ...swing, mechanism: { ...swing.mechanism, angle },
    }, []);
    assert.ok(bound.success);
    assert.equal(bound.value.articulation, "leaf");
    assert.equal(bound.value.crankRadius, undefined);
    const start = angle > 0 ? 0 : 150;
    const track = prepareDriveTrack([bound.value.input], hinge.axes[0]!, start);
    assert.ok(track.success);
    assert.deepEqual([3, 1, 2].map(track.value.at), [start + angle, start, 75]);
  }
  assert.ok(!bindGripMechanism({ ...book, joints: [{ ...hinge, kind: "slider" }] }, row, swing, []).success);
});

test("a swing to a stop ends there wherever the hinge stood at entry", () => {
  for (const [angle, end] of [["forwardStop", 180], ["rest", 0]] as const) {
    const bound = bindGripMechanism(book, row, { ...swing, mechanism: { type: "swing", angle } }, []);
    assert.ok(bound.success);
    for (const start of [40, 120]) {
      const track = prepareDriveTrack([bound.value.input], hinge.axes[0]!, start);
      assert.ok(track.success);
      assert.deepEqual([1, 2, 3, 4].map(track.value.at), [start, (start + end) / 2, end, end]);
    }
  }
  const loaded = bindGripMechanism(book, row, { ...swing, mechanism: {
    type: "swing", angle: "forwardStop", load: { inertia: 1, frictionTorque: 2, maxForce: 8 },
  } }, []);
  assert.ok(!loaded.success);
});

test("a button keeps its measured depression until release and returns for the next press", () => {
  const button: IDriveModel = { ...book, affordances: [
    { id: "edge", kind: "button", frame: Transform.identity(), extent: null, travel: 0.008 },
  ] };
  const request = { ...swing, holdEnd: "middle", mechanism: { type: "press" } } as const;
  const bound = bindGripMechanism(button, row, request, []);
  assert.ok(bound.success);
  const axis: Model.IAxis = { channel: "travel", unit: "m", direction: { x: 0, y: -1, z: 0 }, range: [0, 0.008] };
  const track = prepareDriveTrack([bound.value.input], axis);
  assert.ok(track.success);
  assert.deepEqual([4, 1, 3, 2.5, 1.5, 3.5].map(track.value.at), [0, 0, 0.008, 0.008, 0.004, 0.004]);
  const over = bindGripMechanism(button, row, { ...request, mechanism: { type: "press", travel: 0.01 } }, []);
  assert.ok(over.success && !prepareDriveTrack([over.value.input], axis).success);
  assert.ok(!bindGripMechanism(button, row, { ...request, mechanism: { type: "press", travel: 0 } }, []).success);
});

test("a grip cannot operate an absent hinge or release before the motion ends", () => {
  assert.ok(!bindGripMechanism({ ...book, joints: [] }, row, swing, []).success);
  assert.ok(!bindGripMechanism(book, row, { ...swing, release: "middle" }, []).success);
  const bound = bindGripMechanism(book, row, swing, []);
  assert.ok(bound.success);
  assert.ok(!prepareDriveTrack([bound.value.input], hinge.axes[0]!, 40).success);
});

test("a staged slider holds its entry coordinate until driven to either absolute stop", () => {
  const slider: IDriveModel = {
    ...book,
    joints: [{ ...hinge, kind: "slider", id: "zip", axes: [
      { channel: "travel", unit: "m", range: [0, 0.12], direction: { x: 1, y: 0, z: 0 } },
    ] }],
    affordances: [
      { id: "zip", kind: "slider", frame: Transform.identity(), extent: null },
      { id: "tab", kind: "handle", frame: Transform.identity(), extent: null, rides: "zip" },
    ],
    frames(ids, state, root) {
      return { state, frames: ids.map((id) => id === "zip" ? root : {
        ...root, position: { ...root.position, x: root.position.x + state.zip![0]! },
      }) };
    },
  };
  const prop = { id: "jacket", points: {}, frame, travels: { zip: 0.05 } };
  const rest = bindDrivenProp(prop, slider, new Map());
  assert.ok(rest.success);
  assert.equal(rest.value.travels(10).zip, 0.05);
  assert.equal(rest.value.station("zip")?.({ filmSecond: 0 })?.root.position.x, frame.position.x);
  assert.equal(rest.value.station("tab")?.({ filmSecond: 0 })?.root.position.x, frame.position.x + 0.05);
  for (const travel of ["forwardStop", "rest"] as const) {
    const grip = bindGripMechanism(slider, row, {
      ...swing, target: { type: "site", entity: "jacket", site: "zip" }, mechanism: { type: "slide", travel },
    }, []);
    assert.ok(grip.success);
    const result = bindDrivenProp(prop, slider, new Map([[grip.value.articulation, [grip.value.input]]]));
    assert.ok(result.success);
    assert.equal(result.value.travels(4).zip, travel === "rest" ? 0 : 0.12);
    assert.equal(result.value.travels(1).zip, 0.05);
    const tab = result.value.station("tab");
    assert.ok(tab);
    assert.equal(tab({ filmSecond: 1 })?.velocity?.x, 0);
    assert.equal(Math.sign(tab({ filmSecond: 2 })!.velocity!.x), travel === "rest" ? -1 : 1);
    assert.equal(tab({ filmSecond: 3 })?.velocity?.x, 0);
  }
  for (const travels of [{ zip: 0.13 }, { unknown: 0 }])
    assert.ok(!bindDrivenProp({ ...prop, travels }, slider, new Map()).success);
});

test("a loaded hinge must break free and accelerate within the tangential force budget", () => {
  const model = { ...book, affordances: book.affordances.map((site) => ({
    ...site, frame: Transform.of({ x: 1, y: 0, z: 0 }, frame.rotation),
  })) };
  const drive = (maxForce: number, holdEnd: string) => bindGripMechanism(model, row, {
    ...swing, holdEnd, mechanism: { ...swing.mechanism, angle: 90, load: { inertia: 1, frictionTorque: 2, maxForce } },
  }, []);
  // Peak angular acceleration is 2.267 rad/s² over two seconds and four times that over one.
  assert.ok(drive(5, "turned").success);
  assert.ok(!drive(5, "middle").success);
  assert.ok(!drive(2, "turned").success);
  assert.ok(!drive(4, "turned").success);
});

test("a handle riding a spindle swings about the enclosing hinge with the full lever arm", () => {
  const spindle: Model.IJoint = { ...hinge, kind: "knob", id: "spindle", parent: hinge.id,
    rest: Transform.of({ x: 1, y: 0, z: 0 }, frame.rotation) };
  const result = bindGripMechanism({
    joints: [hinge, spindle], affordances: book.affordances.map((site) => ({
      ...site, rides: spindle.id, frame: spindle.rest,
    })),
  }, row, { ...swing, mechanism: { ...swing.mechanism, load: { inertia: 1, frictionTorque: 2, maxForce: 8 } } }, []);
  assert.ok(result.success);
  assert.equal(result.value.articulation, hinge.id);
});
