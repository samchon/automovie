import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentDeclaration, IAutoMovieEnvironmentEntry, IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentCourt, AutoMovieEnvironmentNetwork, AutoMovieEnvironmentSpine, AutoMovieEnvironmentStack, AutoMovieEnvironmentStations, AutoMovieEnvironmentTiers } from "../../../index";
import { createWorkCounter } from "../place-changes/createWorkCounter";
import { plainBox } from "../place-changes/plainBox";

const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
const cell: IAutoMoviePartSpace = {
  type: "space", id: "compartment",
  places: [{ name: "lamp", frame: frame(0), use: { part: plainBox([0.2, 0.2, 0.2]) } }],
};

type Family = "spine" | "focus" | "court" | "stack" | "network";

function familySpace(family: Family, changed: boolean): IAutoMoviePartSpace {
  const layout: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "booth", choices: { curtain: changed ? "hung" : "bare" },
    axes: { curtain: ["hung", "bare"] },
    entries: [{
      type: "place", id: "panel", when: { axis: "curtain", option: "hung" },
      place: { offset: { x: 2, y: 0, z: 0 } },
      content: { type: "object", model: { part: plainBox([0.2, 1, 1]) } },
    }],
  };
  const room = { ...cell, layout };
  const cells = { name: "bay", keys: ["a", "b"], space: room };
  switch (family) {
    case "spine":
      return AutoMovieEnvironmentSpine.compose({
        id: "row", cells, spacing: 3,
        course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 6 }] },
      });
    case "focus":
      return AutoMovieEnvironmentStations.around({
        id: "center", host: layout, room: { type: "size", width: 6, depth: 6 },
        focus: { id: "desk", model: plainBox([1, 0.8, 1]), relation: { type: "at", at: { x: 0, z: 0 } } },
        stations: { id: "seat", model: plainBox([0.2, 0.4, 0.2]), relation: { keys: ["a", "b"], gap: 0.5 } },
        sites: { use: { x: 0, y: 0.3, z: 0 } },
      });
    case "court":
      return AutoMovieEnvironmentCourt.compose({
        id: "ring", radius: 4, cells, middle: { name: "square", frame: frame(0), space: cell },
      });
    case "stack":
      return AutoMovieEnvironmentStack.compose({ id: "tower", cells, height: 3, links: [] });
    case "network":
      return AutoMovieEnvironmentNetwork.compose({
        id: "street", nodes: [{ name: "west", space: room, frame: frame(-3) }, { name: "east", space: room, frame: frame(3) }],
        links: [{ id: "cross", from: ["west", "lamp"], to: ["east", "lamp"] }],
      });
  }
}

for (const [family, condition] of [
  ["spine", "carried"], ["focus", "carried"], ["stack", "carried"],
  ["focus", "changing"], ["court", "changing"], ["stack", "changing"], ["network", "changing"],
  ["spine", "turned"], ["focus", "turned"], ["network", "turned"],
  ["focus", "carried changing"], ["spine", "carried turned"], ["network", "turned changing"],
] as const) {
  test(condition + " " + family + " keeps its local placements through an edit", () => {
    const counted = createWorkCounter();
    using owner = counted.compiler;
    const read = (compiler: AutoMovieCompiler, edited: boolean) => {
      const moving = condition.includes("carried");
      const turned = edited && condition.includes("turned");
      const changed = edited && condition.includes("changing");
      const input: IAutoMovieEnvironmentDeclaration = {
        id: "lot", type: "environment", entries: [],
        space: {
          type: "space", id: "installation",
          places: moving ? [{ name: "deck", frame: frame(edited ? 4 : 0), use: { part: plainBox([1, 1, 1]) } }] : [],
          children: [{
            name: "set", space: familySpace(family, changed),
            ...(moving && { ride: { part: ["deck"] as const } }),
            place: {
              ...(moving && { on: ["deck"] as const }),
              offset: { x: 0, y: 1, z: 0 },
              ...(turned && { turn: { x: 0, y: 0, z: 1, w: 0 } }),
            },
          }],
        },
      };
      const result = compiler.environment.compile(input);
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      const members = result.value.placements.filter(({ path }) => path[0] === "set");
      const panels = members.filter(({ path }) => path.at(-1) === "panel");
      assert.equal(panels.length, changed ? (family === "focus" ? 1 : 2) : 0);
      const fixed = members.filter(({ path }) => path.at(-1) !== "panel");
      assert.equal(fixed.length, family === "focus" || family === "court" ? 3 : 2);
      const routes = compiler.environment.routeGraph(result.value);
      assert.ok(routes.success);
      if (family === "network") assert.deepEqual(routes.value.links.map(({ length }) => length), [6, 6]);
      return {
        fixed: fixed.map(({ path, frame }) => ({ path, frame })),
        panels: panels.map(({ path, frame }) => ({ path, frame })), warnings: result.warnings ?? [],
      };
    };
    const base = read(owner, false);
    const initial = counted.take("environment.")["environment.layout"] ?? 0;
    assert.ok(initial <= 1);
    assert.deepEqual(read(owner, false), base);
    assert.equal(counted.take("environment.")["environment.layout"] ?? 0, 0);
    const edit = read(owner, true);
    assert.ok((counted.take("environment.")["environment.layout"] ?? 0) <= 1);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(edit, read(fresh, true));
    for (const [i, placed] of edit.fixed.entries()) {
      const before = base.fixed[i]!;
      assert.deepEqual(placed.path, before.path);
      const { x, y, z } = before.frame.position;
      const sign = condition.includes("turned") ? -1 : 1;
      const shift = condition.includes("carried") ? 4 : 0;
      const p = placed.frame.position;
      assert.ok(nclose(p.x, shift + sign * x, 1e-9) && nclose(p.y, 1 + sign * (y - 1), 1e-9) && nclose(p.z, z, 1e-9));
      const q = placed.frame.rotation;
      const up = 1 - 2 * (q.x * q.x + q.z * q.z);
      assert.ok(nclose(up, sign, 1e-9));
    }
    assert.deepEqual(read(owner, false), base);
  });
}

for (const family of ["spine", "focus", "stack", "network"] as const) {
  test("hollow " + family + " keeps its places inside the declared chambers", () => {
    const counted = createWorkCounter();
    const kept = counted.compiler;
    const read = (owner: AutoMovieCompiler, missing: boolean) => {
      const finish = { color: "#666666" };
      const levels = family === "stack" ? ["lower", "upper"] : ["lower"];
      const entries: IAutoMovieEnvironmentEntry[] = levels.map((id, index) => ({
        type: "place", id, content: {
          type: "enclosed", extrude: {
            outline: { type: "rectangle", x: -5, z: -2, width: 10, depth: 7 },
            base: 3 * index - 0.5, height: 2.5, floor: finish, wall: finish,
          },
        },
      }));
      const result = owner.environment.compile({
        type: "environment", id: "mine", space: familySpace(family, false),
        entries: [...entries, {
          type: "place", id: "rock", place: { offset: { x: 0, y: -1, z: 0 } },
          content: {
            type: "mass", height: 7, finish,
            outline: { type: "rectangle", x: -6, z: -3, width: 12, depth: 9 },
            hollows: [...levels, ...(missing ? ["missing"] : [])].map((id) => [id] as const),
          },
        }],
      });
      assert.ok(result.value);
      const floors = levels.map((id) => {
        const room = result.value!.spaces.find(({ path }) => path[0] === id)!;
        const faces = owner.environment.roomFaces({ environment: result.value!, spaceId: room.id });
        assert.ok(faces.success);
        return faces.value.find(({ kind }) => kind === "floor")!.outline[0]!.y;
      });
      assert.deepEqual(floors, family === "stack" ? [-0.5, 2.5] : [-0.5]);
      const members = result.value.placements.filter(({ path }) => path.at(-1) === (family === "focus" ? "desk" : "lamp"));
      assert.equal(members.length, family === "focus" ? 1 : 2);
      for (const { frame: { position: p } } of members) {
        assert.ok(p.x > -5 && p.x < 5 && p.z > -2 && p.z < 5);
        assert.ok(floors.some((y) => p.y > y && p.y < y + 2.5));
      }
      const errors = result.success ? [] : result.errors;
      assert.equal(errors.length, missing ? 1 : 0, JSON.stringify(errors));
      if (missing) assert.ok(errors[0]!.segments.includes("hollows"));
      return { floors, members: members.map(({ path, frame }) => ({ path, frame })), errors, warnings: result.warnings ?? [] };
    };
    const original = read(kept, false);
    const baseLayouts = counted.take("environment.")["environment.layout"] ?? 0;
    assert.ok(baseLayouts <= 1);
    const changed = read(kept, true);
    const changedLayouts = counted.take("environment.")["environment.layout"] ?? 0;
    assert.ok(changedLayouts <= 1);
    assert.deepEqual(changed.members, original.members);
    assert.deepEqual(read(kept, true), changed);
    assert.deepEqual(counted.take("environment."), {});
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(changed, read(fresh, true));
    assert.deepEqual(read(kept, false), original);
    assert.ok((counted.take("environment.")["environment.layout"] ?? 0) <= 1);
    let controlLayouts = 0;
    for (let i = 0; i < 2; ++i) {
      const control = createWorkCounter();
      read(control.compiler, true);
      controlLayouts += control.take("environment.")["environment.layout"] ?? 0;
      control.compiler.close();
    }
    assert.ok(controlLayouts > Math.max(1, changedLayouts), "repeated separate compiles exceed the one-layout bound");
    kept.close();
  });
}

test("keeps its relations in three places along a spine, around a court and in tiers", () => {
  using owner = new AutoMovieCompiler();
  const keys = ["first", "next", "last"];
  const cells = { name: "bay", keys, space: cell };
  for (const [line, square, audience, step, radius, rise] of [
    ["train", "siheyuan", "theatre", 7, 5, 0.4],
    ["trench", "cloister", "stadium", 2, 8, 0.6],
    ["street", "prison", "lecture", 4, 9, 0.3],
  ] as const) {
    const compile = (id: string, space: IAutoMoviePartSpace) => {
      const answer = owner.environment.compile({ type: "environment", id, entries: [], space });
      assert.ok(answer.success, JSON.stringify(!answer.success && answer.errors));
      const bays = answer.value.placements.filter(({ path }) => path.at(-3) === "bay");
      assert.deepEqual(bays.map(({ path }) => path.at(-2)), keys);
      return bays.map(({ frame }) => frame.position);
    };
    const spine = compile(line, AutoMovieEnvironmentSpine.compose({
      id: line, cells, spacing: step,
      course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 3 * step }] },
    }));
    const court = compile(square, AutoMovieEnvironmentCourt.compose({
      id: square, cells, radius, middle: { name: "center", frame: frame(10), space: cell },
    }));
    const tiers = compile(audience, AutoMovieEnvironmentTiers.compose({
      id: audience, cells, rise, run: 1.5,
      stage: { name: "stage", frame: frame(-3), use: cell.places[0]!.use },
      sights: keys.map((key) => ({
        id: key, from: ["bay", key, "lamp"], to: ["stage"], bound: "at-least", share: 1,
      })),
    }));
    for (const i of keys.keys()) {
      assert.ok(nclose(spine[i]!.z, i * step, 1e-9));
      assert.ok(nclose(Math.hypot(court[i]!.x - 10, court[i]!.z), radius, 0.0005));
      assert.ok(nclose(tiers[i]!.y, i * rise, 1e-9));
      assert.ok(nclose(tiers[i]!.z, i * 1.5, 1e-9));
    }
  }
});

test("assembles one supplied seat for a thousand and two thousand places", () => {
  for (const count of [1000, 2000]) {
    const counted = createWorkCounter();
    using owner = counted.compiler;
    assert.ok(owner.parts.replace([{
      type: "part-model", id: "seat", root: { part: plainBox([0.4, 0.45, 0.4]) },
    }]).success);
    const space: IAutoMoviePartSpace = {
      type: "space", id: "booth", places: [{
        name: "seat", frame: frame(0),
        use: { part: { type: "reference", target: "part-model", id: "seat" } },
      }],
    };
    const keys = Array.from({ length: count }, (_, i) => "number-" + i);
    const result = owner.environment.compile({
      type: "environment", id: "aisle", entries: [],
      space: AutoMovieEnvironmentSpine.compose({
        id: "line", cells: { name: "bay", keys, space }, spacing: 0.6,
        course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: count }] },
      }),
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    assert.deepEqual(result.value.placements.map(({ path }) => path[1]), keys);
    assert.ok(nclose(result.value.placements.at(-1)!.frame.position.z, (count - 1) * 0.6, 0.0005));
    const work = counted.take("partModel.");
    assert.equal(work["partModel.compile"], 1);
    assert.equal(work["partModel.space"], 1);
  }
});

test("holds the middle while the surrounding stacks change by key", () => {
  using compiler = new AutoMovieCompiler();
  const original = ["north", "east", "south", "west"];
  for (const keys of [original, ["west", "north", "east"], original]) {
    const stack = AutoMovieEnvironmentStack.compose({
      id: "tower", cells: { space: cell, name: "floor", keys: ["base", "upper"] },
      height: 3, links: [],
    });
    const space = AutoMovieEnvironmentCourt.compose({
      id: "square", radius: 5, cells: { space: stack, name: "tower", keys },
      middle: { name: "center", frame: frame(10), space: cell },
    });
    const result = compiler.environment.compile({ type: "environment", id: "court", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    assert.equal(result.value.placements.length, 2 * keys.length + 1);
    for (const { path, frame: { position } } of result.value.placements) {
      assert.equal(path[0], "center");
      if (path.length === 2) {
        assert.equal(path[1], "lamp");
        assert.deepEqual(position, { x: 10, y: 0, z: 0 });
        continue;
      }
      assert.equal(path[1], "tower");
      assert.ok(keys.includes(path[2]!));
      assert.ok(Math.abs(Math.hypot(position.x - 10, position.z) - 5) < 0.0005);
      assert.equal(position.y, path[4] === "upper" ? 3 : 0);
    }
  }
});

test("turns the court with a middle seated on a supplied support", () => {
  using compiler = new AutoMovieCompiler();
  const read = (name: string) => {
    const court = AutoMovieEnvironmentCourt.compose({
      id: "square", radius: 5, cells: { space: cell, name: "stall", keys: ["first", "last"] },
      middle: { name: "center", place: { on: [name] }, space: cell },
    });
    return compiler.environment.compile({
      type: "environment", id: "market", entries: [],
      space: {
        ...court,
        links: [{
          id: "across",
          from: ["center", "stall", "first", "lamp"],
          to: ["center", "stall", "last", "lamp"],
        }],
        places: [{
          name: "stand", use: cell.places[0]!.use,
          frame: { xyz: [8, 0, 3], xyzw: [0, 1, 0, 0] },
        }],
      },
    });
  };
  const first = read("stand");
  assert.ok(first.success, JSON.stringify(!first.success && first.errors));
  const positions = first.value.placements.filter(({ path }) => path[1] === "stall");
  assert.deepEqual(positions.map(({ path }) => path[2]), ["first", "last"]);
  for (const [index, { frame: { position, rotation } }] of positions.entries()) {
    assert.ok(Math.hypot(position.x - [3, 13][index]!, position.y, position.z - 3) < 0.0005);
    assert.ok(Math.abs(Math.abs(rotation.y) - (index === 0 ? 1 : 0)) < 0.0005);
  }
  const anchors = compiler.environment.anchors(first.value);
  assert.ok(anchors.success);
  for (const placement of positions) {
    const anchor: IAutoMovieEnvironmentAnchor | undefined = anchors.value.find(({ path }) =>
      path.length === placement.path.length && path.every((key, i) => key === placement.path[i]),
    );
    assert.deepEqual(anchor?.frame.position, placement.frame.position);
  }
  const graph = compiler.environment.routeGraph(first.value);
  assert.ok(graph.success);
  const edges = graph.value.links.filter(({ connectorId }) => connectorId === "across");
  assert.equal(edges.length, 2);
  assert.ok(edges.every(({ length }) => Math.abs(length - 10) < 0.0005));
  const missing = read("absent");
  assert.equal(missing.success, false);
  assert.ok(missing.errors.some(({ segments }) => segments.at(-1) === "on"));
  assert.deepEqual(missing.value?.placements.map(({ path }) => path), [["stand"]]);
  const restored = read("stand");
  assert.ok(restored.success);
  assert.deepEqual(restored.value.placements.map(({ path, frame }) => ({ path, frame })),
    first.value.placements.map(({ path, frame }) => ({ path, frame })));
  assert.deepEqual(compiler.environment.routeGraph(restored.value).value?.links, graph.value.links);
});

test("a carried spine keeps the cells on the moving support in their own order", () => {
  using compiler = new AutoMovieCompiler();
  const compose = (keys: readonly string[]) => AutoMovieEnvironmentSpine.compose({
    id: "spine", cells: { name: "car", space: cell, keys },
    course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }] }, spacing: 3,
  });
  for (const keys of [["a", "b", "c"], ["c", "a"]]) {
    const result = compiler.environment.compile({
      type: "environment", id: "train", entries: [],
      space: {
        type: "space", id: "deck",
        places: [{ name: "platform", frame: frame(5), use: { part: plainBox([1, 1, 1]) } }],
        children: [{
          name: "line", space: compose(keys), ride: { part: ["platform"] },
          place: { on: ["platform"], offset: { x: 0, y: 1, z: 0 } },
        }],
      },
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const lamps = result.value.placements.filter(({ path }) => path[0] === "line");
    assert.deepEqual(lamps.map(({ path }) => path[2]), keys);
    assert.deepEqual(lamps.map(({ frame }) => frame.position.x), keys.map(() => 5));
    assert.deepEqual(lamps.map(({ frame }) => frame.position.z), keys.length === 3 ? [0, 3, 6] : [0, 3]);
  }
});

test("a changing stack prepares one layout for five and ten floors", () => {
  for (const size of [5, 10]) {
    const counted = createWorkCounter();
    using owner = counted.compiler;
    const keys = Array.from({ length: size }, (_, i) => "f" + i);
    const read = (compiler: AutoMovieCompiler, floors: string[], height: number) => {
      const space = AutoMovieEnvironmentStack.compose({
        id: "stack", cells: { name: "floor", space: cell, keys: floors }, height, links: [],
      });
      const made = compiler.environment.compile({ type: "environment", id: "tower", entries: [], space });
      assert.ok(made.success, JSON.stringify(!made.success && made.errors));
      assert.deepEqual(made.value.placements.map(({ path }) => path[1]), floors);
      return made.value.placements.map(({ frame }) => frame.position.y);
    };
    const work = () => counted.take("environment.")["environment.layout"] ?? 0;
    const first = read(owner, keys, 3);
    assert.deepEqual(first, keys.map((_, i) => 3 * i));
    assert.ok(work() <= 1);
    assert.deepEqual(read(owner, keys, 3), first);
    assert.equal(work(), 0);
    const taller = read(owner, keys, 4);
    assert.deepEqual(taller, keys.map((_, i) => 4 * i));
    assert.ok(work() <= 1);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, keys, 4), taller);
    assert.deepEqual(read(owner, keys, 3), first);
    assert.ok(work() <= 1);
    // Separate requests for independent floors lose the shared layout.
    for (const key of keys) assert.deepEqual(read(owner, [key], 3), [0]);
    assert.ok(work() > 1, "individually requested floors must exceed the shared layout budget");
  }
});

test("a turned stack shares one level and the same local rise at five and ten levels", () => {
  const counted = createWorkCounter();
  using compiler = counted.compiler;
  assert.ok(compiler.parts.replace([{
    type: "part-model", id: "lamp", root: cell.places[0]!.use,
  }]).success);
  const level: IAutoMoviePartSpace = {
    ...cell,
    places: [{
      name: "lamp", frame: frame(0),
      use: { part: { type: "reference", target: "part-model", id: "lamp" } },
    }],
  };
  for (const count of [5, 10]) {
    const keys = Array.from({ length: count }, (_, i) => "floor-" + i);
    const stack = AutoMovieEnvironmentStack.compose({
      id: "tower", cells: { name: "level", space: level, keys }, height: 3, links: [],
    });
    const result = compiler.environment.compile({
      type: "environment", id: "turned", entries: [],
      space: {
        type: "space", id: "set", places: [],
        children: [{ name: "tower", space: stack, frame: { xyz: [0, 0, 0], xyzw: [0, 0, 1, 0] } }],
      },
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    assert.equal(result.value.placements.length, count);
    assert.equal(result.value.placements.at(-1)!.frame.position.y, count === 5 ? -12 : -27);
    assert.deepEqual(result.value.placements.map(({ path }) => path[2]), keys);
    const runs = counted.take("partModel.");
    assert.equal(runs["partModel.compile"] ?? 0, count === 5 ? 1 : 0);
    assert.equal(runs["partModel.space"], 1);
  }
});
