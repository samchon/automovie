import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMoviePartScene } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentGate, AutoMovieEnvironmentLayout, AutoMovieEnvironmentSpace } from "../../index";
import { plainDoor } from "../../internal/test/place-changes/plainDoor";

test("pairs thresholds once and distinguishes absent copies from an empty list", () => {
  for (const keys of [undefined, [], ["a/b", "a"], ["a", "a/b"]] as const) {
    const reads: string[] = [];
    const places: AutoMovieEnvironmentGate.IThreshold["placement"][] = [
      {
        name: "pair", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        use: {
          part: plainDoor(),
          ...(keys === undefined ? {} : { copies: keys.map((key, i) => ({
            key, frame: { xyz: [i * 2, 0, 0], xyzw: [0, 0, 0, 1] } as const,
          })) }),
        },
      },
      { name: "side", frame: { xyz: [4, 0, 0], xyzw: [0, 0, 0, 1] }, use: { part: plainDoor() } },
    ];
    const threshold = (i: number): AutoMovieEnvironmentGate.IThreshold => ({
      get placement() {
        const placement = places[i]!;
        reads.push(placement.name);
        return placement;
      },
      control: i ? "second" : "first", active: i ? [5, 45] : [10, 90],
    });
    const gate = AutoMovieEnvironmentGate.compose({
      id: "doors", maxActive: 1, thresholds: [threshold(0), threshold(1)],
    });
    assert.deepEqual(reads, ["pair", "side"]);
    assert.deepEqual(gate.places, places);
    const paths = keys === undefined ? [["pair"]] : keys.map((key) => ["pair", key]);
    assert.deepEqual(gate.controlLimits, [{ id: "doors", maxActive: 1, members: [
      ...paths.map((thing) => ({ thing, control: "first", active: [10, 90] })),
      { thing: ["side"], control: "second", active: [5, 45] },
    ] }]);
  }
});

function gateScenes(compiler: AutoMovieCompiler) {
  const rig = { type: "reference", target: "part-model", id: "gate" } as const;
  assert.ok(compiler.parts.replace([{ type: "part-model", id: rig.id, root: { part: plainDoor({}) } }]).success);
  const threshold = (name: string, x: number): AutoMovieEnvironmentGate.IThreshold => ({
    placement: { name, frame: { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }, use: { part: rig } },
    control: "swing", active: [10, 90],
  });
  const move = (
    body: string,
    keys: readonly (readonly [number, number, number])[],
  ): IAutoMoviePartScene["statements"][number] => ({
    type: "group", id: "group-" + body,
    statements: [
      ...keys.map(([second], index) => ({
        type: "instant" as const, id: body + index, at: { type: "second" as const, second },
      })),
      {
        type: "keys", id: "swing-" + body, body, pace: { type: "keyed" },
        keys: keys.map(([, value, rate], index) => ({
          at: { type: "instant", id: body + index },
          values: [{ of: "swing", value, rate }],
        })),
      },
    ],
  });
  return (maxActive: number, copies?: readonly string[], closeInner = false, explicit: boolean | "layout" = false,
    control = "swing", active: readonly [number, number] = [10, 90]) => {
    const outer = { ...threshold("outer", 0), control, active };
    const space = AutoMovieEnvironmentGate.compose({
      id: "airlock", maxActive,
      thresholds: copies === undefined ? [outer, threshold("inner", 2)] : [
        {
          ...outer,
          placement: {
            ...outer.placement, name: "pair",
            use: { part: rig, copies: copies.map((key) => ({
              key, frame: { xyz: [key === "outer" ? 0 : 2, 0, 0], xyzw: [0, 0, 0, 1] },
            })) },
          },
        },
        threshold("side", 4),
      ],
    });
    return compiler.parts.scene({
      space: explicit === "layout" ? AutoMovieEnvironmentSpace.compose({
        id: "airlock", places: space.places,
        layout: AutoMovieEnvironmentLayout.create({ id: "limit", entries: [], controlLimits: space.controlLimits }),
      }) : explicit ? AutoMovieEnvironmentSpace.compose({
        id: "airlock", places: space.places,
        controlLimits: [{ id: "airlock", maxActive, members: [
          { thing: ["pair", "outer"], control: "swing", active: [10, 90] },
          { thing: ["pair", "inner"], control: "swing", active: [10, 90] },
          { thing: ["side"], control: "swing", active: [10, 90] },
        ] }],
      }) : space,
      bodies: ["outer", "inner"].map((name, i) => ({
        id: "body-" + name, fixed: true, rig,
        replaces: { path: copies === undefined ? [name] : ["pair", name], iterations: [] },
        start: {
          in: { type: "world" },
          place: { position: { x: i * 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      })),
      body: "body-outer", seconds: 5, attachments: [], bindings: [],
      tolerance: { distance: 0.001, time: 0.001, angle: 0.1 },
      statements: [
        move("body-outer", [[0, 90, 0], [4, 10, -80], [5, 0, 0]]),
        move("body-inner", closeInner ? [[0, 0, 0], [5, 0, 0]] : [[0, 0, 0], [2, 0, 0], [3, 10, 80], [5, 90, 0]]),
      ],
      request: { controls: ["swing"], ports: [] },
    });
  };
}

test("Gate.compose applies the requested control and active interval", () => {
  using compiler = new AutoMovieCompiler();
  const scene = gateScenes(compiler);
  const narrow = scene(1, undefined, false, false, "swing", [85, 90]);
  assert.ok(narrow.success, JSON.stringify(!narrow.success && narrow.errors));
  narrow.value.close();
  const missing = scene(1, undefined, false, false, "missing");
  assert.ok(!missing.success && missing.errors.some(({ reason }) => reason.includes("missing")), JSON.stringify(!missing.success && missing.errors));
  const wide = scene(1);
  assert.ok(!wide.success && wide.motion && wide.errors.some(({ reason }) => reason.includes("outer.swing")));
  const again = scene(1, undefined, false, false, "swing", [85, 90]);
  assert.ok(again.success);
  again.value.close();
});

test("Gate.compose reports an unsupported threshold course and preserves its sibling", () => {
  using compiler = new AutoMovieCompiler();
  const threshold = (name: string, x: number) => ({
    placement: { name, frame: { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }, use: { part: plainDoor() } },
    control: "swing", active: [10, 90],
  }) as const;
  const pair = threshold("pair", 0);
  const use = {
    ...pair.placement.use,
    course: { shape: { type: "line", along: "x", align: "min", length: 2 }, count: 2 },
  } as const;
  const permitted: typeof use extends AutoMovieEnvironmentGate.IThreshold["placement"]["use"] ? true : false = false;
  assert.equal(permitted, false);
  Reflect.set(pair.placement, "use", use);
  const gate = AutoMovieEnvironmentGate.compose({
    id: "doors", maxActive: 1, thresholds: [pair, threshold("side", 5)],
  });
  const result = compiler.environment.compile({ type: "environment", id: "hall", entries: [], space: gate });
  assert.ok(!result.success && result.errors.some(({ segments }) => segments.includes("course")),
    JSON.stringify(!result.success && result.errors));
  const sideOnly = compiler.environment.compile({
    type: "environment", id: "hall", entries: [],
    space: AutoMovieEnvironmentGate.compose({
      id: "doors", maxActive: 1, thresholds: [threshold("side", 5), threshold("other", 7)],
    }),
  });
  assert.ok(sideOnly.success, JSON.stringify(!sideOnly.success && sideOnly.errors));
  const side = result.value?.placements.find(({ path }) => path[0] === "side");
  assert.ok(side);
  assert.deepEqual(side, sideOnly.value.placements.find(({ path }) => path[0] === "side"));
});

test("binds the active copies of a gate threshold", () => {
  using compiler = new AutoMovieCompiler();
  const scene = gateScenes(compiler);
  for (const keys of [["outer", "inner"], ["inner", "outer"]]) {
    for (const explicit of [false, true, "layout"] as const) {
      const overlap = scene(1, keys, false, explicit);
      assert.equal(overlap.success, false);
      assert.ok(overlap.motion);
      assert.equal(overlap.errors.length, 1, JSON.stringify(overlap.errors));
      const { reason, value } = overlap.errors[0]!;
      assert.match(reason, /outer\.swing/);
      assert.match(reason, /inner\.swing/);
      assert.ok(Array.isArray(value));
      assert.ok(nclose(value[0], 3, 0.001) && nclose(value[1], 4, 0.001));
      assert.equal(value[2], 1);
      const closed = scene(1, keys, true, explicit);
      assert.ok(closed.success, JSON.stringify(!closed.success && closed.errors));
      closed.value.close();
    }
  }
});

test("reports two open thresholds from second three to four and keeps their motion", () => {
  using compiler = new AutoMovieCompiler();
  const scene = gateScenes(compiler);
  const allowed = scene(2);
  assert.ok(allowed.success, JSON.stringify(!allowed.success && allowed.errors));
  allowed.value.close();
  const breach = scene(1);
  assert.equal(breach.success, false);
  assert.ok(breach.motion);
  assert.equal(breach.errors.length, 1, JSON.stringify(breach.errors));
  const { reason, value } = breach.errors[0]!;
  assert.match(reason, /outer\.swing/);
  assert.match(reason, /inner\.swing/);
  assert.ok(Array.isArray(value));
  assert.ok(nclose(value[0], 3, 0.001) && nclose(value[1], 4, 0.001));
  assert.equal(value[2], 1);
});
