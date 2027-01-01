import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import { box } from "./internal/test/box";
import { cubeModel } from "./internal/test/saloonRooms";

function at(line: number): IAutoMovieCompilerLocation {
  return { file: "place.ts", line, column: 1 };
}

test("object bounds follow the receiving port across alias edits and undo", () => {
  using retained = new AutoMovieCompiler();
  const cube = cubeModel("block", 1);
  for (const [port, low, high] of [["side", 0, 1], ["back", -1, 0], ["middle", -0.5, 0.5], ["side", 0, 1]] as const) {
    using fresh = new AutoMovieCompiler();
    const room: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "room",
      entries: [{
        type: "place", id: "block", content: { type: "object", model: {
          part: { type: "reference", target: "part-model", id: cube.id },
          slot: {
            prior: [{ demand: { mount: "origin" }, names: { ports: { origin: "back" } } }],
            demand: { mount: "origin" }, names: { ports: { origin: port } },
          },
        } },
      }],
    };
    for (const compiler of [retained, fresh]) {
      assert.ok(compiler.replace([cube, room]).success);
      for (let read = 0; read < 2; ++read) {
        const layout = compiler.environment.compile("room");
        assert.ok(layout.success, JSON.stringify(layout.success ? [] : layout.errors));
        assert.equal(layout.value.placements.length, 1);
        const { bounds } = layout.value.placements[0]!;
        assert.ok(bounds);
        assert.deepEqual([bounds.min.z, bounds.max.z], [low, high]);
      }
    }
  }
});

test("a keyed slot keeps its own source and current ordinal when the repeated layout moves", () => {
  using compiler = new AutoMovieCompiler();
  const key = "east/1";
  const room = (line: number, width: number): IAutoMoviePartSpace => ({
    type: "space", id: "room", places: [],
    layout: {
      type: "environment", id: "layout", location: at(line),
      entries: [{
        type: "place", id: "shelf", location: at(line + 1),
        content: { type: "object", model: {
          ...cubeModel("shelf", 1).root, slot: { demand: { maxSize: { x: width } } },
        } },
      }],
    },
  });
  function read(keys: readonly string[], width: number, line: number) {
    const input: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "store", location: at(1), entries: [],
      space: {
        type: "space", id: "floor", places: [], children: [{
          name: "row", location: at(2), space: room(3, 1),
          repeat: {
            keys, relation: { type: "grid", columns: 2, stepX: 4, stepZ: 4 },
            byKey: { [key]: { space: room(line, width) } },
          },
        }],
      },
    };
    using fresh = new AutoMovieCompiler();
    const result = compiler.environment.compile(input);
    assert.deepEqual(result, fresh.environment.compile(input));
    assert.ok(result.value);
    const displayed = compiler.environment.display(result.value);
    assert.ok(displayed.success);
    assert.deepEqual(displayed.value.map(({ placement }) => placement).sort(),
      ["store/row/east%2F1/shelf", "store/row/west/shelf"]);
    const errors = result.success ? [] : result.errors;
    assert.deepEqual(errors.map(({ kind, path, sources, iterations, value, causes }) => ({
      kind, path, sources, iterations, value, causes: causes?.map((cause) => cause.kind),
    })), width === 1 ? [] : [{
      kind: "dependency", path: '$.space.row["east/1"].layout.entries.shelf.content.model.slot.demand.maxSize.x',
      sources: [at(1), at(2), at(line), at(line + 1)], iterations: [keys.indexOf(key)],
      value: 1, causes: ["range"],
    }]);
    assert.deepEqual(result.warnings ?? [], []);
    return result.value.placements.map(({ path, frame, bounds, iterations }) => ({ path, frame, bounds, iterations }));
  }
  for (const keys of [["west", key], [key, "west"]]) {
    const before = read(keys, 1, 10);
    assert.deepEqual(before.map(({ path, iterations }) => [path, iterations]),
      keys.map((id, i) => [["row", id, "shelf"], [i]]));
    assert.deepEqual(read(keys, 0.5, 10), before);
    assert.deepEqual(read(keys, 0.5, 20), before);
    assert.deepEqual(read(keys, 1, 10), before);
  }
});

test("a child lookup expires when the named part is supplied, removed and restored", () => {
  using compiler = new AutoMovieCompiler();
  const input: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "store", entries: [],
    space: {
      type: "space", id: "floor", places: [], children: [{
        name: "bay/2", frame: { xyz: [4, 0, 0], xyzw: [0, 0, 0, 1] },
        space: {
          type: "space", id: "bay", places: [], layout: {
            type: "environment", id: "plan", location: at(7),
            entries: [
              { type: "place", id: "stock", content: { type: "object", model: {
                location: at(8), part: { type: "reference", target: "part-model", id: "crate" },
              } } },
              { type: "place", id: "fixed", place: { offset: { x: 3, y: 0, z: 0 } },
                content: { type: "object", model: cubeModel("fixed", 1).root } },
            ],
          },
        },
      }],
    },
  };
  function read(width?: number) {
    const declarations = width === undefined ? [input] : [input, cubeModel("crate", width)];
    using fresh = new AutoMovieCompiler();
    assert.ok(compiler.replace(declarations).success);
    assert.ok(fresh.replace(declarations).success);
    const result = compiler.environment.compile("store");
    assert.deepEqual(result, fresh.environment.compile("store"));
    assert.ok(result.value);
    const errors = result.success ? [] : result.errors;
    assert.deepEqual(errors.map(({ kind, path, value, sources }) => [kind, path, value, sources]),
      width === undefined ? [[
        "reference", '$.space["bay/2"].layout.entries.stock.content.model', "crate", [at(7), at(8)],
      ]] : []);
    assert.deepEqual(result.warnings ?? [], []);
    const display = compiler.environment.display(result.value);
    assert.ok(display.success);
    assert.deepEqual(display.value.map(({ placement }) => placement).sort(), width === undefined
      ? ["store/bay%2F2/fixed"] : ["store/bay%2F2/fixed", "store/bay%2F2/stock"]);
    const rows = result.value.placements;
    assert.deepEqual(rows.map(({ path }) => path), width === undefined
      ? [["bay/2", "fixed"]] : [["bay/2", "stock"], ["bay/2", "fixed"]]);
    if (width !== undefined) {
      const stock = rows[0]!;
      assert.ok(stock.bounds);
      assert.equal(stock.frame.position.x, 4);
      assert.equal(stock.bounds.max.x - stock.bounds.min.x, width);
    }
    const fixed = rows.at(-1)!;
    assert.equal(fixed.frame.position.x, 7);
    return { frame: fixed.frame, bounds: fixed.bounds };
  }
  const fixed = read();
  for (const width of [1, 2, undefined, 1]) assert.deepEqual(read(width), fixed);
});

test("a nested model conflict reports its authored declaration once and retains both frames and material warnings", () => {
  using compiler = new AutoMovieCompiler();
  function read(conflict: boolean) {
    const input: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "yard", entries: [],
      space: {
        type: "space", id: "room", places: [],
        layout: {
          type: "environment", id: "plan", entries: [{
            type: "place", id: "set", content: {
              type: "furnishing", room: { type: "size", width: 12, depth: 10 },
              pieces: [
                { id: "first", model: { ...box(1), location: at(5) },
                  relation: { type: "at", at: { x: -2, z: 0 } } },
                { id: "second", model: conflict ? { ...box(2), location: at(8) }
                  : { type: "reference", target: "model", id: "box", location: at(8) },
                  relation: { type: "at", at: { x: 2, z: 0 } } },
              ],
            },
          }],
        },
      },
    };
    const result = compiler.environment.compile(input);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(result, fresh.environment.compile(input));
    assert.ok(result.value);
    const errors = result.success ? [] : result.errors;
    assert.deepEqual(errors.map(({ kind, path, value, sources }) => [kind, path, value, sources]), conflict ? [
      ["duplicate", "$.space.layout.entries[0].content.pieces[1].model.id", "box", [at(5), at(8)]],
    ] : []);
    assert.deepEqual(result.warnings?.map(({ kind, path, causes }) => [kind, path, causes?.map((cause) => cause.kind)]),
      ["first", "second"].flatMap((piece) => ["color", "roughness"].map((field) => [
        "dependency", "$.space.layout.entries.set.content.pieces." + piece + ".model.parts[0]." + field, ["unsupported"],
      ])));
    const display = compiler.environment.display(result.value);
    assert.ok(display.success);
    assert.deepEqual(display.value.map(({ placement }) => placement), ["yard/set/first", "yard/set/second"]);
    return result.value.placements.map(({ path, frame, bounds }) => ({ path, frame, bounds }));
  }
  const before = read(false);
  assert.deepEqual(before.map(({ frame }) => frame.position.x), [-2, 2]);
  assert.deepEqual(read(true), before);
  assert.deepEqual(read(false), before);
});

test("missing object and opening models keep the other object, the room and the independent opening", () => {
  using compiler = new AutoMovieCompiler();
  function read(mode: "valid" | "omitted" | "null" | "missing part") {
    const model = { ...cubeModel("item", 1).root };
    const object = { type: "object", model } as const;
    const fill = { type: "model", model } as const;
    if (mode === "missing part") Reflect.set(model, "part", undefined);
    if (mode === "omitted") for (const owner of [object, fill]) Reflect.deleteProperty(owner, "model");
    if (mode === "null") for (const owner of [object, fill]) Reflect.set(owner, "model", null);
    const input: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "yard", entries: [
        { type: "place", id: "object", content: object },
        { type: "place", id: "other", place: { offset: { x: 12, y: 0, z: 0 } },
          content: { type: "object", model: cubeModel("other", 1).root } },
        { type: "place", id: "house", content: {
          type: "building", wallThickness: 0.15, slabThickness: 0.1, finish: { color: "#887766", roughness: 0.6 },
          levels: [{
            id: "floor", height: 3, rooms: [{
              id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 },
            }],
            openings: ["west", "east"].map((id, i) => ({
              id, kind: "window", wall: {
                from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
              },
              along: { align: "center" as const, offset: i === 0 ? -1.5 : 1.5 }, sill: 0,
              fill: i === 0 ? fill : { type: "model" as const, model: cubeModel("east", 1).root },
            })),
          }],
        } },
      ],
    };
    using fresh = new AutoMovieCompiler();
    const result = compiler.environment.compile(input);
    assert.deepEqual(result, fresh.environment.compile(input));
    assert.ok(result.value);
    assert.deepEqual((result.success ? [] : result.errors).map(({ kind, path, reason }) => [kind, path, reason]),
      mode === "valid" ? [] : [
        ["reference", "$.entries.object.content.model", "Missing placed model."],
        ["reference", "$.entries.house.content.levels.floor.openings.west.fill.model", "Missing placed model."],
      ]);
    assert.deepEqual(result.warnings ?? [], []);
    assert.deepEqual(result.value.spaces.map(({ path }) => path), [["house", "floor", "hall"]]);
    const display = compiler.environment.display(result.value);
    assert.ok(display.success);
    const keep = new Set(["yard/other", "yard/house/floor/east"]);
    const occupants = new Set([...keep, "yard/object", "yard/house/floor/west"]);
    const expected = [...(mode === "valid" ? occupants : keep)].sort();
    assert.deepEqual(display.value.map(({ placement }) => placement).filter((id) => occupants.has(id)).sort(), expected);
    assert.deepEqual(result.value.placements.map(({ id }) => id).filter((id) => occupants.has(id)).sort(), expected);
    return result.value.placements.filter(({ id }) => keep.has(id)).map(({ path, frame, bounds }) => ({ path, frame, bounds }));
  }
  const before = read("valid");
  for (const mode of ["omitted", "null", "missing part", "valid"] as const)
    assert.deepEqual(read(mode), before);
});
