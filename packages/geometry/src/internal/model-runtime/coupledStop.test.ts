import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMovieRigCoupling,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";
import { widgetModel } from "../test/model/widgetModel";

function gear(follower: string, leader: string, ratio: number): IAutoMovieRigCoupling {
  return {
    type: "sum", id: follower + "Drive", range: { least: 0, most: 0 },
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: -ratio },
    ],
  };
}

function arm(offset: number, reach: number, ratio: number): IAutoMovieModelDeclaration {
  const point = { part: "shape", offset: { x: 1 + offset } };
  const end = (z: number) => ({ point, plane: { part: null, offset: { z }, turn: { x: 90 } } });
  return widgetModel({
    joints: [
      { id: "tip", kind: "hinge", at: { part: null, offset: { x: offset } }, rides: "base", carries: ["shape"] },
      { id: "base", kind: "hinge", at: { part: null }, carries: [], travel: end(-reach), reverse: end(reach) },
    ],
    sites: [{ id: "end", at: point }],
    rig: { couplings: [gear("tip", "base", ratio)] },
  });
}

test("model stops measure the first contact through coaxial and offset followers in both directions", () => {
  // The last unit segment turns twice as far as the first.
  for (const [offset, reach, degrees] of [
    [0, 0.5, 15], [0, 1, 45], [1, (1 + Math.sqrt(3)) / 2, 30], [1, 0, 0],
  ] as const) {
    const { view } = createCachedModelHarness();
    const built = view.compile(arm(offset, reach, 1));
    assert.ok(built.success);
    const prepared = view.prepare(built.value, { tables: ["pose", "state"], sites: ["end"] });
    assert.ok(prepared.success);
    const reader = prepared.value;
    for (const id of ["base", "tip"]) {
      const site = built.value.model.affordances.find((one) => one.id === id)!;
      assert.ok(site.kind === "hinge");
      assert.ok(Math.abs(site.travel! - degrees) < 1e-10);
      assert.ok(Math.abs((site.reverse ?? 0) - degrees) < 1e-10);
      for (const q of [site.travel!, -(site.reverse ?? 0)]) {
        const pose = reader.read({ type: "pose", state: { [id]: [q] } });
        assert.ok(pose.success);
        const tip = pose.value.affordances.find((one) => one.id === "end")!;
        assert.ok(Math.abs(tip.frame.translation.z + Math.sign(q) * reach) < 1e-12);
      }
    }
    const past = reader.read({ type: "state", state: { base: [degrees + 1] } });
    assert.ok(!past.success);
    assert.deepEqual(past.value?.state, { base: [degrees + 1], tip: [degrees + 1] });
  }
});

test("opposed hinges cannot reach a plane off their stationary tip", () => {
  const { view } = createCachedModelHarness();
  const result = view.compile(arm(0, 0.5, -1));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
    ["range", "joints", 1, "travel"], ["range", "joints", 1, "reverse"],
    ["range", "rig", "couplings", 0],
  ]);
});

test("a slide stop follows a ratio through an intermediate drive and ignores independent riders", () => {
  const { view } = createCachedModelHarness();
  const point = { part: "shape" };
  const along = { x: 0, y: 1, z: 0 };
  const result = view.compile(widgetModel({
    joints: [
      {
        id: "lift", kind: "slider", axis: along, at: { part: null }, carries: [],
        travel: { point, plane: { part: null, offset: { y: 3 } } },
      },
      { id: "handle", kind: "slider", axis: along, at: { part: null }, carries: [] },
      { id: "free", kind: "hinge", at: { part: null }, rides: "lift", carries: [], travel: 20 },
      { id: "end", kind: "slider", axis: along, at: { part: null }, rides: "free", carries: ["shape"] },
    ],
    rig: { couplings: [gear("end", "handle", -1), gear("handle", "lift", -2)] },
  }));
  assert.ok(result.success);
  const lift = result.value.model.affordances.find((place) => place.id === "lift")!;
  assert.ok(lift.kind === "slider");
  assert.equal(lift.travel, 1);
  const prepared = view.prepare(result.value, { tables: ["state"], sites: [] });
  assert.ok(prepared.success);
  const state = prepared.value.read({ type: "state", state: { lift: [1] } });
  assert.ok(state.success);
  assert.deepEqual(state.value.state, { lift: [1], free: [0], handle: [-2], end: [2] });
});

test("a sliding driver stops at the projected reach of its rotating follower", () => {
  const { view } = createCachedModelHarness();
  const point = { part: "shape", offset: { x: 1 } };
  const result = view.compile(widgetModel({
    joints: [
      {
        id: "car", kind: "slider", axis: { x: 0, y: 0, z: -1 }, at: { part: null }, carries: [],
        travel: { point, plane: { part: null, offset: { z: -1 }, turn: { x: 90 } } },
      },
      { id: "wheel", kind: "hinge", at: { part: null }, rides: "car", carries: ["shape"] },
    ],
    sites: [{ id: "end", at: point }],
    rig: { couplings: [gear("wheel", "car", 60)] },
  }));
  assert.ok(result.success);
  const car = result.value.model.affordances.find((place) => place.id === "car")!;
  assert.ok(car.kind === "slider");
  // Half a metre of slide plus the vertical projection of the arm at 30 degrees.
  assert.ok(Math.abs(car.travel! - 0.5) < 1e-12);
  const prepared = view.prepare(result.value, { tables: ["pose"], sites: ["end"] });
  assert.ok(prepared.success);
  const pose = prepared.value.read({ type: "pose", state: { car: [car.travel!] } });
  assert.ok(pose.success);
  const tip = pose.value.affordances.find((one) => one.id === "end")!;
  assert.ok(Math.abs(tip.frame.translation.z + 1) < 1e-12);
});

for (const bias of [false, true])
  test(`part stops retain a constant ${bias ? "leader" : "offset"} in a sum`, () => {
    const part = pair(true, 0, 0.5);
    const tip = part.joins.tip;
    assert.ok(tip?.type === "hinge");
    const offset = bias ? 0 : 10;
    const result = AutoMovieGeometryModel.assemblePart({
      id: "crank", root: { part: {
        ...part,
        joins: { ...part.joins, tip: { ...tip, home: 10 } },
        rig: {
          channels: bias ? [{ id: "bias", unit: "deg", rest: 10, range: null }] : [],
          couplings: [{
            type: "sum", id: "link", range: { least: offset, most: offset },
            terms: [
              { coordinate: { of: "tip" }, factor: 1 },
              { coordinate: { of: "base" }, factor: -1 },
              ...(bias ? [{ coordinate: { of: "bias" }, factor: -1 }] : []),
            ],
          }],
        },
      } },
    });
    assert.ok(result.success);
    const limit = result.value.controls.base!.range![1];
    const prepared = AutoMovieGeometryModel.preparePart(result.value, { ports: ["end"], controls: ["base", "tip"] });
    assert.ok(prepared.success);
    const pose = prepared.value.pose({ base: limit });
    assert.ok(pose.success);
    assert.ok(Math.abs(limit - 15) < 1e-10, String(limit));
    assert.ok(Math.abs(pose.value.values.tip! - 25) < 1e-10);
    assert.ok(Math.abs(pose.value.ports.end!.xyz[2] + 0.5) < 1e-12);
  });

test("a stroke uses the final range of a driver with a coupled stop", () => {
  const part = pair(true, 0, 0.5);
  const result = AutoMovieGeometryModel.assemblePart({
    id: "crank", root: { part: {
      ...part,
      rig: {
        channels: [{ id: "gauge", unit: "deg", rest: 0, range: null }],
        couplings: [
          gear("tip", "base", 1),
          { type: "stroke", id: "meter", leader: { of: "base" }, follower: { of: "gauge" }, travel: 45 },
        ],
      },
      controls: { ...part.controls, gauge: { channel: "gauge" } },
    } },
  });
  assert.ok(result.success);
  const limit = result.value.controls.base!.range![1];
  const prepared = AutoMovieGeometryModel.preparePart(result.value, { ports: [], controls: ["base", "gauge"] });
  assert.ok(prepared.success);
  const pose = prepared.value.pose({ base: limit });
  assert.ok(pose.success);
  assert.ok(Math.abs(pose.value.values.gauge! - 45) < 1e-10, String(pose.value.values.gauge));
});

test("a stroke whose own ratio depends on the stop reports the circular path once", () => {
  const result = AutoMovieGeometryModel.assemblePart({
    id: "crank", root: { part: {
      ...pair(true, 0, 0.5),
      rig: { couplings: [{
        type: "stroke", id: "link", leader: { of: "base" }, follower: { of: "tip" }, travel: 45,
      }] },
    } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments.slice(-4)), [["joins", "base", "stops", 0]]);
  assert.match(result.errors[0]!.reason, /unresolved transmission/);
});

test("a reversing table reaches the stop first between knots with both axes away from zero at home", () => {
  const part = pair(true, 0, 0.5);
  const { base, tip } = part.joins;
  assert.ok(base?.type === "hinge" && tip?.type === "hinge");
  const result = AutoMovieGeometryModel.assemblePart({
    id: "cam", root: { part: {
      ...part,
      joins: {
        base: { ...base, range: [10, 60], home: 10 },
        tip: { ...tip, range: [5, 45], home: 5 },
      },
      rig: { couplings: [{
        type: "table", id: "cam", leader: { of: "base" }, follower: { of: "tip" },
        rows: [
          { leader: 10, follower: 5 }, { leader: 20, follower: 5 },
          { leader: 30, follower: 35 }, { leader: 60, follower: 5 },
        ],
      }] },
    } },
  });
  assert.ok(result.success);
  // After ten degrees of free travel the tip adds three degrees per degree.
  const limit: number = result.value.controls.base!.range![1];
  assert.ok(Math.abs(limit - 25) < 1e-10);
  const prepared = AutoMovieGeometryModel.preparePart(result.value, { ports: ["end"], controls: ["base", "tip"] });
  assert.ok(prepared.success);
  const pose = prepared.value.pose({ base: limit });
  assert.ok(pose.success);
  assert.ok(Math.abs(pose.value.values.tip! - 20) < 1e-10);
  assert.ok(Math.abs(pose.value.ports.end!.xyz[2] + 0.5) < 1e-12);
});

function port(x: number, z: number = 0, plane: boolean = false): IAutoMoviePartPort {
  return {
    frame: { xyz: [x, 0, z], xyzw: plane ? [Math.SQRT1_2, 0, 0, Math.SQRT1_2] : [0, 0, 0, 1] },
    accepts: "both",
  };
}

function pair(coupled: boolean, offset: number, reach: number): IAutoMoviePartAssembly {
  const point = { use: "last", name: "end" };
  return {
    type: "assembly", base: "post",
    uses: {
      post: { part: { type: "frame", ports: { pivot: port(0), wall: port(0, -reach, true) } } },
      first: { part: { type: "frame", ports: { pivot: port(0), next: port(offset) } } },
      last: { part: {
        type: "leaf",
        element: { shape: { type: "box", width: 1, height: 1, depth: 1 }, material: "wood", weight: { type: "measured", kg: 1 } },
        ports: { pivot: port(0), end: port(1) },
      } },
    },
    joins: {
      base: {
        type: "hinge", from: { use: "post", name: "pivot" }, to: { use: "first", name: "pivot" },
        range: [-10, 90],
        stops: [{ point, plane: { use: "post", name: "wall" }, ...(coupled && { coupled: true as const }) }],
      },
      tip: {
        type: "hinge", from: { use: "first", name: "next" }, to: { use: "last", name: "pivot" },
        range: [-10, 90], drive: "follower",
      },
    },
    controls: { base: { joint: "base" }, tip: { joint: "tip" } },
    ports: { end: point }, rig: { couplings: [gear("tip", "base", 1)] },
  };
}

test("part stops distinguish the coupled path from a turn with other joints at home", () => {
  for (const [coupled, offset, reach, degrees] of [
    [false, 0, 0.5, 30], [true, 0, 0.5, 15], [true, 1, (1 + Math.sqrt(3)) / 2, 30], [true, 0, 2, 90],
  ] as const) {
    const part = pair(coupled, offset, reach);
    const result = AutoMovieGeometryModel.assemblePart({ id: "pair", root: { part } });
    assert.ok(result.success);
    const range = result.value.controls.base!.range!;
    assert.equal(range[0], -10);
    assert.ok(Math.abs(range[1] - degrees) < 1e-10);
    assert.deepEqual(result.value.joints.find((joint) => joint.id === "base")!.axes[0]!.range, range);
    const prepared = AutoMovieGeometryModel.preparePart(result.value, { ports: ["end"], controls: ["base", "tip"] });
    assert.ok(prepared.success);
    const pose = prepared.value.pose({ base: range[1] });
    assert.ok(pose.success);
    assert.equal(pose.value.values.tip, range[1]);
    const z: number = coupled ? (reach === 2 ? 0 : -reach) : -Math.sqrt(3) / 2;
    assert.ok(Math.abs(pose.value.ports.end!.xyz[2] - z) < 1e-12);
  }
});
