import { vclose } from "@automovie/config";
import type {
  IAutoMovieModel,
  IAutoMovieModelPlace,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { identity } from "../rigid-transforms/transform/identity";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";

function supplied({ id, ...model }: IAutoMovieModel): IAutoMovieSuppliedModel.IGeometry {
  return { type: "supplied-model", id, source: { type: "asset", model } };
}

function arm(site: string = "tip", socket: boolean = false): IAutoMovieModel {
  const at = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
  const port = (x: number) => ({ frame: at(x), accepts: "both" }) as const;
  const freedom = { range: { least: -45, most: 45 }, rest: 0 };
  const made = AutoMovieGeometryModel.assemblePart({
    id: "arm",
    root: { part: {
      type: "assembly",
      base: "stand",
      uses: {
        stand: { part: {
          type: "frame", ports: { pivot: port(1) },
          sites: { base: { frame: at(0), surface: { type: "point" } } },
        } },
        ...(socket && { hub: { part: {
          type: "frame", ports: { pivot: port(0), center: port(0) },
        } } }),
        bar: { part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 2, height: 0.1, depth: 0.1 },
            material: "wood", weight: { type: "measured", kg: 1 },
          },
          ports: { edge: port(-1) },
          sites: { end: { frame: at(1), surface: { type: "point" } } },
        } },
      },
      joins: {
        swing: {
          type: "hinge", range: [-20, 100], home: 10,
          from: { use: "stand", name: "pivot" },
          to: socket ? { use: "hub", name: "pivot" } : { use: "bar", name: "edge" },
        },
        ...(socket && { bearing: {
          type: "ball", from: { use: "hub", name: "center" }, to: { use: "bar", name: "edge" },
          axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 },
          x: freedom, y: freedom, twist: freedom,
        } }),
      },
      sites: { base: { use: "stand", name: "base" }, [site]: { use: "bar", name: "end" } },
      controls: { turn: { joint: "swing" } },
    } },
  });
  assert.ok(made.success);
  return made.value.scene;
}

test("a supplied part scene carries its tip and drawing through the joint, independently of control names", () => {
  for (const [name, socket] of [["tip", false], ["swing", false], ["tip", true]] as const) {
    const scene = arm(name, socket);
    const source = supplied(scene);
    const { view } = createCachedModelHarness();
    const joints = view.product(source, { type: "joints" });
    assert.ok(joints.success, JSON.stringify(joints));
    const carrier = scene.affordances!.find(({ id }) => id === name)!.rides!;
    assert.notEqual(carrier, name);
    if (name === "tip") assert.equal(carrier, "swing");
    assert.deepEqual(joints.value.map(({ id, axes, parts }) => [id, axes[0]!.range, parts]),
      [[carrier, [-30, 90], [scene.parts[0]!.id]]]);
    const reader = view.prepare(source, { tables: ["pose"], sites: [] });
    assert.ok(reader.success);
    const [posed, beyond] = reader.value.batch([
      { type: "pose", state: { [carrier]: [90] } },
      { type: "pose", state: { [carrier]: [91] } },
    ]);
    assert.ok(posed.success && !beyond.success);
    assert.deepEqual(beyond.errors.map(({ kind }) => kind), ["range"]);
    const tip = posed.value.affordances.find(({ id }) => id === name)!;
    assert.ok(vclose(tip.frame.translation, { x: 1, y: 0, z: -2 }, 1e-12));
    assert.ok(vclose(posed.value.parts[0]!.transform!.translation, { x: 1, y: 0, z: -1 }, 1e-12));
    assert.deepEqual(posed.value.affordances.find(({ id }) => id === "base")!.frame, identity());
  }
});

test("an asset orders travelling affordances by parent and localizes each carried site", () => {
  const scene = arm();
  const frame = (x: number) => ({ ...identity(), translation: { x, y: 0, z: 0 } });
  const affordances: IAutoMovieModelPlace[] = [
    { id: "end", frame: frame(3), extent: null, rides: "slide" },
    { id: "slide", frame: frame(2), extent: null, kind: "slider", travel: 1,
      rides: "turn", parts: [scene.parts[0]!.id] },
    { id: "turn", frame: frame(1), extent: null, kind: "hinge", endless: true },
  ];
  const { view } = createCachedModelHarness();
  const source = supplied({ ...scene, affordances });
  const joints = view.product(source, { type: "joints" });
  assert.ok(joints.success);
  assert.deepEqual(joints.value.map(({ id, parent, rest, axes }) =>
    [id, parent, rest.translation.x, axes[0]!.range]), [
    ["turn", null, 1, null], ["slide", "turn", 1, [0, 1]],
  ]);
  const sites = view.product(source, { type: "sites" });
  assert.ok(sites.success);
  assert.deepEqual(sites.value.map(({ id, link, affordance }) =>
    [id, link, affordance.frame.translation.x]), [
    ["end", "slide", 1], ["slide", "slide", 0], ["turn", "turn", 0],
  ]);
  const reader = view.prepare(source, { tables: ["pose"], sites: [] });
  assert.ok(reader.success);
  const [posed] = reader.value.batch([{ type: "pose", state: { turn: [90], slide: [1] } }]);
  assert.ok(posed.success);
  assert.ok(vclose(posed.value.affordances[0]!.frame.translation, { x: 1, y: 0, z: -3 }, 1e-12));
  assert.ok(vclose(posed.value.parts[0]!.transform!.translation, { x: 1, y: 0, z: -2 }, 1e-12));
});

test("invalid supplied carriers keep ordered reference findings and unrelated travel", () => {
  const scene = arm();
  const place = { frame: identity(), extent: null };
  const source = supplied({ ...scene, affordances: [
    { ...place, id: "base" },
    { ...place, id: "tip", rides: "lost" },
    { ...place, id: "face", rides: "base" },
    { ...place, id: "a", kind: "hinge", rides: "b" },
    { ...place, id: "b", kind: "hinge", rides: "a" },
    { ...place, id: "slide", kind: "slider", reverse: 1 },
  ] });
  const result = createCachedModelHarness().view.product(source, { type: "joints" });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]),
    [1, 2, 3, 4].map((i) => ["reference", "source", "model", "affordances", i, "rides"]));
  assert.deepEqual(result.value?.map(({ id, axes }) => [id, axes[0]!.range]), [["slide", [-1, 0]]]);
});
