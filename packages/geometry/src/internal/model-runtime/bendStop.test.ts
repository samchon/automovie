import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
  IAutoMovieModelPoseSample,
  IAutoMovieModelReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createCachedModelHarness } from "../test/model/createCachedModelHarness";
import { widgetModel } from "../test/model/widgetModel";

const about = { x: 0, y: 0, z: 1 };
const by = { coordinate: { of: "load" }, full: 1 };
const rig = { channels: [{ id: "load", unit: "share" as const, rest: 0, range: { least: -1, most: 1 } }] };
const point = { part: "marker" };
const stop = (x: number): IAutoMovieModelJointTravel.IEnd => ({
  point, plane: { part: null, offset: { x }, turn: { z: -90 } },
});

function pointer(x: number, full: number): IAutoMovieModelDeclaration {
  return widgetModel({
    parts: [
      { id: "stem", shape: { type: "box", height: 2, width: 0.1, depth: 0.1 } },
      { id: "marker", shape: { type: "box", height: 0.1, width: 0.1, depth: 0.1 } },
    ],
    connections: [{ parent: { part: "stem", offset: { y: -2 } }, child: point }],
    joints: [
      { id: "pivot", kind: "hinge", rides: "extend", at: { part: null }, carries: ["marker"], travel: 20 },
      { id: "extend", kind: "slider", at: { part: "stem", align: { y: "min" } }, carries: [], travel: 1 },
    ],
    bends: [{
      id: "spring", part: "stem", about, held: 0.5, longest: 1, halvings: 1,
      by: { ...by, full }, stop: stop(x),
    }],
    rig, sites: [{ id: "tip", at: point }, { id: "other", at: { part: "stem", align: { y: "max" } } }],
  });
}

function loaded(reader: IAutoMovieModelReader, load: number): IAutoMovieModelPoseSample {
  const pose = reader.read({ type: "pose", state: { load: [load] } });
  assert.ok(pose.success);
  return pose.value;
}

test("bend stop projects a rigid descendant with its slide and pivot at rest and scales both branches", () => {
  for (const [x, degrees, full] of [[1, 30, 1], [1, 30, -1], [2, 90, 1], [0, 0, 1]] as const) {
    const { view } = createCachedModelHarness();
    const result = view.compile(pointer(x, full));
    assert.ok(result.success);
    const reader = view.prepare(result.value, { tables: ["pose"], sites: ["tip", "other"] });
    assert.ok(reader.success);
    for (const share of [0, 0.5, 1, -1, 0]) {
      const { state, affordances } = loaded(reader.value, full * share);
      assert.ok(Math.abs(state.spring1![0]! - share * degrees) < 1e-10);
      assert.ok(Math.abs(state.spring0![0]! + share * degrees) < 1e-10);
      assert.deepEqual([state.extend, state.pivot], [[0], [0]]);
      const tip = affordances.find((site) => site.id === "tip")!.frame.translation;
      const other = affordances.find((site) => site.id === "other")!.frame.translation;
      assert.ok(Math.abs(tip.x - 2 * other.x) < 1e-12);
      if (share === 1) assert.ok(Math.abs(tip.x - x) < 1e-12);
      if (share === 0.5 && x > 0) assert.ok(0 < tip.x && tip.x < x);
    }
  }
});

test("bend stop takes the first of two crossings on the bending course with a bound plane", () => {
  const { view } = createCachedModelHarness();
  const tip = { part: "blade", align: { y: "min" as const } };
  // A straight four-link blade turns its three free links by 30, 60 and 90 degrees.
  const reach = 1.5 + Math.sqrt(3) / 2;
  const result = view.compile(widgetModel({
    draw: { family: "blade", units: { reach: "m" }, fixed: { reach } },
    parts: [{ id: "blade", shape: { type: "box", width: 0.1, height: 4, depth: 0.1 } }],
    bends: [{
      id: "flex", part: "blade", about, longest: 1, halvings: 2, by,
      stop: { point: tip, plane: { part: null, offset: { x: { dimension: "reach" } }, turn: { z: -90 } } },
    }],
    rig, sites: [{ id: "end", at: tip }],
  }));
  assert.ok(result.success);
  const reader = view.prepare(result.value, { tables: ["pose"], sites: ["end"] });
  assert.ok(reader.success);
  const pose = loaded(reader.value, 1);
  for (const id of ["flex1", "flex2", "flex3"])
    assert.ok(Math.abs(pose.state[id]![0]! - 30) < 1e-10);
  const end = pose.affordances.find((site) => site.id === "end")!;
  assert.ok(Math.abs(end.frame.translation.x - reach) < 1e-12);
});

test("bend stop reports a missed plane and an unrelated point at the declared stop", () => {
  for (const target of [stop(3), { ...stop(1), point: { part: null } }]) {
    const { view } = createCachedModelHarness();
    const spec = pointer(1, 1);
    const result = view.compile({ ...spec, bends: [{ ...spec.bends![0]!, stop: target }] });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [["range", "bends", 0, "stop"]]);
    assert.ok(result.value);
    const turns = result.value.model.affordances.flatMap((site) =>
      site.kind === "hinge" && site.id.startsWith("spring") ? [site.travel] : []);
    assert.deepEqual(turns, [0, 0]);
  }
});

test("bend stop measures from the first held end to a part carried directly on the last link", () => {
  const { view } = createCachedModelHarness();
  const spec = pointer(1, 1);
  const result = view.compile({
    ...spec, joints: [],
    connections: [{ parent: { part: "stem", offset: { y: 2 } }, child: point }],
    bends: [{ ...spec.bends![0]!, held: "first", carries: ["marker"] }],
  });
  assert.ok(result.success);
  const reader = view.prepare(result.value, { tables: ["pose"], sites: ["tip"] });
  assert.ok(reader.success);
  const pose = loaded(reader.value, 1);
  assert.ok(Math.abs(pose.state.spring1![0]! + 30) < 1e-10);
  const tip = pose.affordances.find((site) => site.id === "tip")!;
  assert.ok(Math.abs(tip.frame.translation.x - 1) < 1e-12);
  const range = reader.value.joints.find(({ id }) => id === "spring1")!.axes[0]!.range!;
  assert.ok(Math.abs(range[0] + 30) < 1e-10 && Math.abs(range[1] - 30) < 1e-10);
});

test("bend stop needs a single driven bend and excludes competing travel measures", () => {
  const spec = pointer(1, 1);
  const { by: _, ...free } = spec.bends![0]!;
  for (const bend of [free, { ...free, by, held: "both" as const }, { ...free, by, turn: 60 }]) {
    const { view } = createCachedModelHarness();
    const result = view.compile({ ...spec, bends: [bend] });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [["range", "bends", 0]]);
  }
});
