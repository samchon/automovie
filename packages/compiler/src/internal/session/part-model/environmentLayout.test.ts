import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentFurnishing,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import type { IAutoMovieCompilerFamilies } from "../../../session";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";
import { collectSpaceControlLimits } from "./collectSpaceControlLimits";
import { resolveOccurrenceScale } from "./resolveOccurrenceScale";

function products(compiler: Pick<IAutoMovieCompilerFamilies, "environment">, layout: IAutoMovieCompiledEnvironment) {
  const world = compiler.environment.collisionWorld(layout);
  const anchors = compiler.environment.anchors(layout);
  assert.ok(world.success, JSON.stringify(world.success || world.errors));
  assert.ok(anchors.success, JSON.stringify(anchors.success || anchors.errors));
  return { world, anchors };
}

test.each(["b/c", "__proto__"])("checks each copy in the scaled template or the replacement selected by its literal key %s", (key) => {
  using compiler = new AutoMovieCompiler();
  const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
  const bay = (limit: number): IAutoMoviePartSpace => ({
    type: "space", id: "bay", bindings: { clearance: { dimension: "width" } },
    places: [{
      name: "shelf", frame: frame(0), use: {
        ...cubeModel("box", 1).root,
        slot: { demand: { maxSize: { x: { dimension: "clearance" }, y: 1 } } },
        copies: [
          { key: "near", frame: frame(0) },
          { key: "far/end", frame: frame(2), values: { clearance: limit } },
        ],
      },
    }],
  });
  const hall = (limit: number): IAutoMovieEnvironmentDeclaration => ({
    type: "environment", id: "hall", entries: [],
    space: {
      type: "space", id: "aisle", places: [],
      draw: { family: "aisle", units: { width: "m" }, fixed: { width: 1 } },
      children: [{
        name: "row", scale: 2, space: bay(1), repeat: {
          keys: ["a", key, "d"],
          relation: { type: "grid", columns: 3, stepX: 10, stepZ: 10 },
          byKey: { [key]: { space: bay(limit) } },
        },
      }],
    },
  });
  for (const limit of [1, 0.75, 1]) {
    const input = hall(limit);
    using fresh = new AutoMovieCompiler();
    const result = compiler.environment.compile(input);
    assert.deepEqual(result, fresh.environment.compile(input));
    assert.ok(result.value);
    assert.equal(result.value.placements.length, 6);
    assert.equal(result.success, limit === 1);
    if (!result.success) {
      assert.deepEqual(result.errors.map(({ segments }) => segments), [
        ["space", "children", 0, "repeat", "byKey", key, "space", "places", 0,
          "use", "copies", 1, "slot", "demand", "maxSize", "x"],
      ]);
      assert.ok(result.errors[0]!.reason.includes("1.5 m"));
    }
  }
});

test("a replacement and its control limit follow the same literal member through reorder and removal", () => {
  const street = (room: string, scale: number): IAutoMoviePartSpace => {
    const base = saloonRooms();
    return {
      ...base,
      children: base.children!.map((child) => ({ ...child, scale })),
      controlLimits: [{
        id: "swing", maxActive: 1,
        members: ["left", "right"].map((control) => ({
          thing: [room, ...SALOON] as const, control, active: [10, 60] as const,
        })),
      }],
    };
  };
  const key = "__proto__";
  for (const keys of [["a/b", key], [key, "a/b"], ["a/b"], ["a/b", key]]) {
    const yard: IAutoMoviePartSpace = {
      type: "space", id: "yard", places: [], children: [{
        name: "row", scale: 2, space: street("r0", 1), repeat: {
          keys, relation: { type: "grid", columns: 2, stepX: 160, stepZ: 160 },
          byKey: { [key]: { space: street("r1", 3) } },
        },
      }],
    };
    const limits = collectSpaceControlLimits(yard);
    assert.equal(limits.length, keys.length);
    if (!keys.includes(key))
      assert.equal(resolveOccurrenceScale(yard, ["row", key, "r1", ...SALOON]), null);
    for (const [i, member] of keys.entries()) {
      const { limit, segments } = limits[i]!;
      const selected = member === key;
      const door = ["row", member, selected ? "r1" : "r0", ...SALOON];
      assert.deepEqual(segments, selected
        ? ["space", "children", 0, "repeat", "byKey", key, "space", "controlLimits", 0]
        : ["space", "children", 0, "space", "controlLimits", 0]);
      assert.deepEqual(limit.members.map(({ thing }) => thing), [door, door]);
      assert.deepEqual(resolveOccurrenceScale(yard, door), { scale: selected ? 6 : 2, referenceId: "saloon" });
    }
  }
  for (const kind of ["count", "span"]) for (const count of [2, 1, 0, 2]) {
    const yard: IAutoMoviePartSpace = {
      type: "space", id: "yard", places: [], children: [{
        name: "row", scale: 2, space: street("r0", 1), repeat: {
          ...(kind === "count" ? { count } : { span: { length: count * 160, spacing: 160 } }),
          keyPrefix: "bay/", relation: { type: "grid", columns: 2, stepX: 160, stepZ: 160 },
          byKey: { "bay/1": { space: street("r1", 3) } },
        },
      }],
    };
    const members = new Map<IAutoMoviePartSpace.IChildRepeat, ReadonlySet<string>>();
    const limits = collectSpaceControlLimits(yard, members);
    assert.equal(limits.length, count);
    assert.deepEqual(resolveOccurrenceScale(yard, ["row", "bay/1", "r1", ...SALOON], members),
      count === 2 ? { scale: 6, referenceId: "saloon" } : null);
  }
});

test.each([4, 8])("updates all %i rotated members while retaining unchanged local assemblies", (count) => {
  let assemblies = 0;
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" && name === "partModel.assembleUse") ++assemblies;
    },
  });
  const keys = Array.from({ length: count }, (_, i) => "bay/" + i);
  const bay = (name: string, width: number): IAutoMoviePartSpace => ({
    type: "space", id: "bay", places: [{
      name, frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
      use: { part: { type: "leaf", ports: {}, element: {
        shape: { type: "box", width, height: 1, depth: 0.5 },
        material: "wood", weight: { type: "measured", kg: 1 },
      } } },
    }],
  });
  const hall = (x: number, active: readonly string[], replace: boolean): IAutoMovieEnvironmentDeclaration => ({
    type: "environment", id: "hall", entries: [], space: {
      type: "space", id: "hall", places: [], children: [{
        name: "wing", frame: { xyz: [x, 0, 0], xyzw: [0, 0.6, 0, 0.8] },
        space: {
          type: "space", id: "wing", places: [], children: [{
            name: "row", space: bay("case", 2), repeat: {
              keys: active, relation: { type: "grid", columns: count, stepX: 5, stepZ: 5 },
              ...(replace && { byKey: { [keys[1]!]: { space: bay("wide/case", 3) } } }),
            },
          }],
        },
      }],
    },
  });
  const read = (
    x: number, active: readonly string[], replace: boolean, expected: number,
  ): IAutoMovieCompiledEnvironment => {
    const input = hall(x, active, replace);
    assert.ok(compiler.replace([input]).success);
    const result = compiler.environment.compile("hall");
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    assert.equal(assemblies, expected);
    using fresh = new AutoMovieCompiler();
    assert.ok(fresh.replace([input]).success);
    const reference = fresh.environment.compile("hall");
    assert.deepEqual(result, reference);
    assert.ok(reference.success);
    assert.deepEqual(products(compiler, result.value), products(fresh, reference.value));
    assert.equal(result.value.placements.length, active.length);
    for (const [index, key] of active.entries()) {
      const { bounds, path }: IAutoMovieEnvironment.IPlacement = result.value.placements[index]!;
      const wide = replace && key === keys[1];
      assert.deepEqual(path, ["wing", "row", key, wide ? "wide/case" : "case"]);
      assert.ok(bounds);
      // The quaternion has cos = 0.28 and sin = 0.96. Project the original box once.
      const width = wide ? 3 : 2;
      assert.ok(Math.abs(bounds.max.x - bounds.min.x - (0.28 * width + 0.96 * 0.5)) < 1e-9);
      assert.ok(Math.abs(bounds.max.z - bounds.min.z - (0.96 * width + 0.28 * 0.5)) < 1e-9);
    }
    return result.value;
  };
  const held = read(0, keys, false, 1);
  const before = structuredClone(products(compiler, held));
  const moved = read(7, keys, false, 1);
  for (const [i, item] of held.placements.entries())
    assert.ok(Math.abs(moved.placements[i]!.frame.position.x - item.frame.position.x - 7) < 1e-9);
  read(7, keys, true, 2);
  read(7, keys.slice(1).reverse(), true, 2);
  assert.deepEqual(read(0, keys, false, 2), held);
  assert.deepEqual(products(compiler, held), before);
});

// The query runs once for the whole hall. Only its answer tells how many
// child definitions were lowered and how many frames were projected.
function measuredSession(work: { lowers: number; frames: number }) {
  return createSession({}, {
    ...productionServices,
    environment(registry, host) {
      return productionServices.environment({
        register<Key, Value, Kind extends string, Fallback>(
          definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
        ) {
          if (definition.name !== "environment.elements") return registry.register(definition);
          return registry.register<Key, Value, Kind, Fallback>({
            ...definition,
            execute(context, key, before) {
              const answer = definition.execute(context, key, before);
              const snapshot: unknown = answer.value;
              assert.ok(snapshot && typeof snapshot === "object" && "counts" in snapshot);
              const { counts } = snapshot;
              assert.ok(counts && typeof counts === "object");
              assert.ok("childSpacesLowered" in counts && typeof counts.childSpacesLowered === "number");
              assert.ok("framesEvaluated" in counts && typeof counts.framesEvaluated === "number");
              work.lowers += counts.childSpacesLowered;
              work.frames += counts.framesEvaluated;
              return answer;
            },
          });
        },
      }, host);
    },
  });
}

test.each([4, 8])("projects %i repeated layouts from the original solid after keyed edits", (count) => {
  const work = { lowers: 0, frames: 0 };
  const session = measuredSession(work);
  const compiler = session.open("");
  const keys = Array.from({ length: count }, (_, i) => "bay/" + i);
  const bay = (width: number, name = "case"): IAutoMoviePartSpace => ({
    type: "space", id: "bay", places: [],
    layout: {
      type: "environment", id: "room", entries: [{
        type: "place", id: name,
        place: { turn: { x: 0, y: 0.6, z: 0, w: 0.8 } },
        content: {
          type: "mass", height: 1,
          outline: { type: "rectangle", x: 0, z: 0, width, depth: 0.5 },
          finish: { color: "#805030", material: "wood" },
        },
      }],
    },
  });
  const read = (
    x: number, active: readonly string[], width: number | readonly number[],
    edited: string = keys[1]!, name = "case",
  ): IAutoMovieCompiledEnvironment => {
    const byKey = typeof width === "number"
      ? { [edited]: { space: bay(width, name) } }
      : Object.fromEntries(active.map((key, i) => [key, { space: bay(width[i]!) }]));
    const input: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "hall", entries: [], space: {
        type: "space", id: "hall", places: [], children: [{
          name: "wing", frame: { xyz: [x, 0, 0], xyzw: [0, 0.6, 0, 0.8] },
          space: {
            type: "space", id: "wing", places: [], children: [{
              name: "row", space: bay(2), repeat: {
                keys: active, relation: { type: "grid", columns: count, stepX: 5, stepZ: 5 },
                byKey,
              },
            }],
          },
        }],
      },
    };
    using fresh = new AutoMovieCompiler();
    assert.ok(session.database.submit("", [input]).success);
    assert.ok(fresh.replace([input]).success);
    const result = compiler.environment.compile("hall");
    const reference = fresh.environment.compile("hall");
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    assert.ok(reference.success);
    assert.deepEqual(result, reference);
    const actual = products(compiler, result.value);
    assert.deepEqual(actual, products(fresh, reference.value));
    const display = compiler.environment.display(result.value);
    assert.ok(display.success);
    assert.deepEqual(display, fresh.environment.display(reference.value));
    assert.deepEqual(display.value.map(({ placement }) => placement), result.value.placements.map(({ id }) => id));
    for (const { placement, model } of display.value) {
      assert.equal(model.id, placement);
      assert.deepEqual(model.materials.map(({ id }) => id), [placement]);
      for (const part of model.parts) assert.equal(part.material, placement);
    }
    const solids = actual.world.value.anchored;
    assert.equal(solids.length, count);
    assert.equal(result.value.placements.length, count);
    const byId = new Map(solids.map((solid) => [solid.entryId, solid]));
    const frames = new Map(actual.anchors.value.map(({ path, frame }) => [JSON.stringify(path), frame]));
    assert.equal(byId.size, count);
    for (const [index, key] of active.entries()) {
      const row: IAutoMovieEnvironment.IPlacement = result.value.placements[index]!;
      const entry = key === edited ? name : "case";
      assert.deepEqual(row.path, ["wing", "row", key, entry, "facade"]);
      assert.equal(row.id, "hall/wing/row/" + key.replaceAll("/", "%2F") + "/" + entry + "/facade");
      assert.deepEqual(row.iterations, [index]);
      assert.deepEqual(frames.get(JSON.stringify(["wing", "row", key, entry])), row.frame);
      const solid = byId.get(row.id);
      assert.ok(solid && row.bounds);
      // Each yaw has cosine 0.28 and sine 0.96. The grid uses only the
      // parent yaw. The solid uses both, giving cosine -0.8432 and sine 0.5376.
      const originX = x + 0.28 * 5 * index;
      const originZ = -0.96 * 5 * index;
      const span = typeof width === "number" ? (key === edited ? width : 2) : width[index]!;
      for (const bounds of [row.bounds, solid.bounds]) {
        assert.ok(Math.abs(bounds.min.x - (originX - 0.8432 * span)) < 1e-9);
        assert.ok(Math.abs(bounds.max.x - (originX + 0.5376 * 0.5)) < 1e-9);
        assert.ok(Math.abs(bounds.min.y) < 1e-9);
        assert.ok(Math.abs(bounds.max.y - 1) < 1e-9);
        assert.ok(Math.abs(bounds.min.z - (originZ - 0.5376 * span - 0.8432 * 0.5)) < 1e-9);
        assert.ok(Math.abs(bounds.max.z - originZ) < 1e-9);
      }
    }
    return result.value;
  };
  try {
    const held = read(0, keys, 2);
    assert.deepEqual(work, { lowers: 1, frames: count });
    const before = structuredClone(products(compiler, held));
    const appearance = structuredClone(compiler.environment.display(held));
    read(7, keys, 2);
    assert.deepEqual(work, { lowers: 1, frames: count * 2 });
    read(7, keys, 3);
    assert.deepEqual(work, { lowers: 2, frames: count * 2 + 1 });
    const reversed = keys.slice().reverse();
    read(7, reversed, 3);
    assert.deepEqual(work, { lowers: 2, frames: count * 3 + 1 });
    const replaced = reversed.map((key) => "new/" + key);
    const edited = "new/" + keys[1]!;
    read(7, replaced, 3, edited);
    assert.deepEqual(work, { lowers: 2, frames: count * 4 + 1 });
    read(7, replaced, 3, edited, "locker");
    assert.deepEqual(work, { lowers: 3, frames: count * 4 + 2 });
    assert.deepEqual(products(compiler, held), before);
    assert.deepEqual(compiler.environment.display(held), appearance);
    assert.deepEqual(read(0, keys, 2), held);
    assert.equal(work.lowers, 3);
    assert.deepEqual(products(compiler, held), before);
    const widths = keys.map((_, i) => 1 + i / 10);
    read(0, keys, widths);
    assert.equal(work.lowers, 3 + count);
    read(7, keys, widths);
    assert.equal(work.lowers, 3 + count);
    assert.deepEqual(compiler.environment.display(held), appearance);
  } finally {
    session.database.close();
  }
});

type Fault = "relation" | "outline" | "model";

function furnishedBay(fault?: Fault): IAutoMovieEnvironmentDeclaration {
  const model = cubeModel("block", 0.5).root;
  const target = { id: "target", model, relation: { type: "at", at: { x: 2, z: 0 } } } as const;
  if (fault === "model") Reflect.deleteProperty(target, "model");
  if (fault === "relation") Reflect.set(target.relation, "type", "unplaced");
  const outline = { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } as const;
  if (fault === "outline") Reflect.set(outline, "type", "triangle");
  return {
    type: "environment", id: "bay", entries: [
      {
        type: "place", id: "unit", content: {
          type: "furnishing", room: { type: "size", width: 10, depth: 6 },
          pieces: [target, { id: "other", model, relation: { type: "at", at: { x: -2, z: 0 } } }],
        },
      },
      {
        type: "place", id: "house", place: { offset: { x: 8, y: 0, z: 0 } },
        content: {
          type: "building", wallThickness: 0.15, slabThickness: 0.1,
          finish: { color: "#887766", material: "wood" },
          levels: [{ id: "floor", height: 3, rooms: [{ id: "hall", outline }] }],
        },
      },
    ],
  };
}

test.each(["relation", "outline", "model"] as const)(
  "locates the selected %s fault on the current source and preserves repeated siblings",
  (fault) => {
    let layouts = 0;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" && name === "environment.layout") ++layouts;
      },
    });
    const target = "B/2";
    const keys = ["A", target];
    const location = (line: number) => ({ file: "market.ts", line, column: 4 });
    function read(active: string[], bad: boolean, line: number, useTemplate = false): IAutoMovieCompiledEnvironment {
      const bay = (selected: boolean): IAutoMoviePartSpace => ({
        type: "space", id: "stall", places: [], location: location(selected ? line : 2),
        layout: furnishedBay(selected && bad ? fault : undefined),
      });
      const input: IAutoMovieEnvironmentDeclaration = {
        type: "environment", id: "market", entries: [],
        space: {
          type: "space", id: "market", places: [], children: [{
            name: "row", space: bay(useTemplate), repeat: {
              keys: active, relation: { type: "grid", columns: 2, stepX: 24, stepZ: 24 },
              byKey: { [useTemplate ? "A" : target]: { space: bay(!useTemplate) } },
            },
          }],
        },
      };
      using fresh = new AutoMovieCompiler();
      assert.ok(compiler.replace([input]).success && fresh.replace([input]).success);
      const result = compiler.environment.compile("market");
      const reference = fresh.environment.compile("market");
      assert.deepEqual(result, reference);
      assert.ok(result.value && reference.value);
      assert.deepEqual(products(compiler, result.value), products(fresh, reference.value));
      const shown = compiler.environment.display(result.value);
      assert.ok(shown.success);
      assert.deepEqual(shown, fresh.environment.display(reference.value));
      const failed = bad && active.includes(target);
      assert.equal(result.success, !failed);
      if (!result.success) {
        const suffix = fault === "outline"
          ? ["house", "content", "levels", "floor", "rooms", "hall", "outline", "type"]
          : ["unit", "content", "pieces", "target", ...(fault === "model" ? ["model"] : ["relation", "type"])];
        assert.equal(result.errors.length, 1, JSON.stringify(result.errors));
        const issue = result.errors[0]!;
        assert.equal(issue.kind, fault === "model" ? "reference" : "placement");
        assert.equal(issue.reason, fault === "model" ? "Missing placed model."
          : fault === "outline" ? "Unknown room outline" : "Unknown furniture relation");
        assert.deepEqual(issue.segments, ["space", "row", target, "layout", "entries", ...suffix]);
        assert.equal(issue.path, '$.space.row["B/2"].layout.entries.' + suffix.join("."));
        assert.deepEqual(issue.iterations, [active.indexOf(target)]);
        assert.deepEqual(issue.sources, [location(line)]);
        if (fault !== "model") assert.equal(issue.value, fault === "outline" ? "triangle" : "unplaced");
      }
      const visible = new Set(shown.value.map(({ placement }) => placement));
      for (const key of active) {
        const rows: readonly IAutoMovieEnvironment.IPlacement[] =
          result.value.placements.filter(({ path }) => path[1] === key);
        const affected = failed && key === target;
        assert.ok(rows.every((row) => visible.has(row.id)));
        assert.ok(rows.some(({ path }) => path[2] === "unit" && path[3] === "other"));
        assert.equal(rows.some(({ path }) => path[2] === "unit" && path[3] === "target"),
          !affected || fault === "outline");
        assert.equal(rows.some(({ path }) => path[2] === "house"), !affected || fault !== "outline");
      }
      return result.value;
    }
    const original = read(keys, false, 8);
    const before = structuredClone(products(compiler, original));
    const partial = read(keys, true, 11);
    const surviving = structuredClone(products(compiler, partial));
    const runs = layouts;
    read(keys, true, 17, true);
    assert.equal(layouts, runs);
    read([target, "A"], true, 19);
    read(["A"], true, 20);
    assert.deepEqual(read(keys, false, 8), original);
    assert.deepEqual(products(compiler, original), before);
    assert.deepEqual(products(compiler, partial), surviving);
  },
);

test("staged opening walls keep separate findings for identical malformed layouts", () => {
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.replace([saloonModel()]).success);
  const base = saloonRooms().children![0]!.space;
  const wing: IAutoMoviePartSpace = {
    ...base,
    layout: {
      ...base.layout!,
      entries: [...base.layout!.entries, furnishedBay("relation").entries[0]!],
    },
  };
  const result = compiler.parts.scene({
    space: {
      type: "space", id: "street", places: [], children: [{
        name: "row", space: wing, repeat: {
          keys: ["first", "far/end"], relation: { type: "grid", columns: 2, stepX: 16, stepZ: 16 },
        },
      }],
    },
    bodies: [{
      id: "door", fixed: true, rig: { type: "reference", target: "part-model", id: "saloon" },
      start: { in: { type: "world" }, place: {
        position: { x: -10, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      } },
    }],
    body: "door", seconds: 1, bindings: [], statements: [], attachments: [],
    request: { ports: [], controls: ["left"] },
  });
  assert.ok(!result.success && result.motion);
  assert.deepEqual(result.errors.map((issue) => {
    assert.equal(issue.domain, "compiler");
    assert.equal(issue.reason, "Unknown furniture relation");
    return [issue.path, issue.iterations];
  }), [
    ["$.space.row.first.layout.entries.unit.content.pieces.target.relation.type", [0]],
    ['$.space.row["far/end"].layout.entries.unit.content.pieces.target.relation.type', [1]],
  ]);
});

test("tracks the selected model through omission, replacement, missing input and repair", () => {
  using compiler = new AutoMovieCompiler();
  const room = (visible: boolean, id: string): IAutoMovieEnvironmentDeclaration => ({
    type: "environment", id: "shop", entries: [{
      type: "place", id: "display", content: {
        type: "furnishing", room: { type: "size", width: 8, depth: 8 }, absent: ["table"],
        pieces: [{
          id: "item", model: { part: { type: "reference", target: "part-model", id } },
          relation: { type: "beside", piece: "table", side: "left" },
        }],
        ...(visible && { overrides: { item: { type: "at", at: { x: 0, z: 0 } } } }),
      },
    }],
  });
  const read = (visible: boolean, id: string, left: number, right?: number) => {
    const declarations = [room(visible, id), cubeModel("left", left),
      ...(right === undefined ? [] : [cubeModel("right", right)])];
    using fresh = new AutoMovieCompiler();
    assert.ok(compiler.replace(declarations).success && fresh.replace(declarations).success);
    const result = compiler.environment.compile("shop");
    assert.deepEqual(result, fresh.environment.compile("shop"));
    const size = id === "left" ? left : right;
    if (visible && size === undefined) {
      assert.ok(!result.success && result.errors.some(({ reason }) => /Missing placed model/.test(reason)));
      return;
    }
    assert.ok(result.success);
    assert.equal(result.value.placements.length, visible ? 1 : 0);
    if (visible) {
      const bounds = result.value.placements[0]!.bounds;
      assert.ok(bounds && size !== undefined);
      assert.equal(bounds.max.y - bounds.min.y, size);
    }
  };
  read(false, "right", 1);
  read(true, "right", 1);
  read(true, "right", 1, 1);
  read(true, "left", 1, 1);
  read(true, "left", 1, 2);
  read(true, "left", 0.5, 2);
  read(false, "right", 1);
  read(true, "right", 1, 2);
});

test("omits dependent pieces before resolving their models and reopens overridden branches", () => {
  using compiler = new AutoMovieCompiler();
  const model = cubeModel("block", 0.5).root;
  const missing = { part: { type: "reference", target: "part-model", id: "unavailable" } } as const;
  const room = (move: boolean, absent: readonly string[]): IAutoMovieEnvironmentDeclaration => {
    const content: IAutoMovieEnvironmentFurnishing = {
      type: "furnishing", room: { type: "size", width: 12, depth: 8 }, absent,
      pieces: [
        { id: "rim", model: missing, relation: {
          type: "outline", of: ["stand", "bench"], keys: ["one"], gap: 1, facing: "toward",
        } },
        { id: "bench", model: missing, relation: {
          type: "beside", piece: "stand", side: "left", across: "empty/slot",
        } },
        { id: "book", model, relation: { type: "beside", piece: "rack", side: "left", gap: 1 } },
        { id: "rack", model, relation: { type: "beside", piece: "empty/slot", side: "left" } },
        { id: "stand", model, relation: { type: "at", at: { x: -3, z: 0 } } },
      ],
      ...(move && { overrides: { rack: { type: "at", at: { x: 0, z: 0 } } } }),
    };
    return { type: "environment", id: "shop", entries: [{ type: "place", id: "set", content }] };
  };
  const held = compiler.environment.compile(room(false, ["empty/slot"]));
  assert.ok(held.success);
  assert.deepEqual(held.value.placements.map(({ path }) => path), [["set", "stand"]]);
  for (const move of [true, false]) {
    const input = room(move, ["empty/slot"]);
    const result = compiler.environment.compile(input);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(result, fresh.environment.compile(input));
    assert.ok(result.success);
    assert.deepEqual(result.value.placements.map(({ path }) => path[1]).sort(),
      move ? ["book", "rack", "stand"] : ["stand"]);
  }
  const conflict = compiler.environment.compile(room(false, ["empty/slot", "stand"]));
  assert.ok(!conflict.success && conflict.value);
  assert.deepEqual(conflict.errors.map(({ segments }) => segments), [["entries", 0, "content", "absent", 1]]);
  assert.deepEqual(conflict.value.placements, held.value.placements);
  const required = compiler.environment.compile(room(false, []));
  assert.ok(!required.success && required.errors.some(({ reason }) => /Missing placed model/.test(reason)));
  assert.deepEqual(compiler.environment.compile(room(false, ["empty/slot"])), held);
});

test("checks each part fill against the tighter opening and slot limit before a rotated placement", () => {
  using compiler = new AutoMovieCompiler();
  const input = (width: number, height: number, limit?: number): IAutoMovieEnvironmentDeclaration => {
    const model: IAutoMoviePartUse = {
      ...cubeModel("panel", 1).root,
      ...(limit !== undefined && { slot: { demand: { maxSize: { x: limit } } } }),
    };
    return {
      type: "environment", id: "shop", entries: [{
        type: "place", id: "building", place: { turn: { x: 0, y: 0.6, z: 0, w: 0.8 } },
        content: {
          type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff" },
          levels: [{
            id: "floor", height: 3,
            rooms: ["one", "two"].map((id, i) => ({
              id, outline: { type: "rectangle", x: 4 * i, z: 0, width: 4, depth: 4 },
            })),
            openings: [{
              id: "panel", kind: "window", wall: { from: "one", to: "two" },
              fill: { type: "model", model },
              outline: [
                { x: -width / 2, y: 0 }, { x: width / 2, y: 0 },
                { x: width / 2, y: height }, { x: -width / 2, y: height },
              ],
            }],
          }],
        },
      }],
    };
  };
  const valid = compiler.environment.compile(input(1, 1));
  assert.ok(valid.success, JSON.stringify(valid.success || valid.errors));
  const panel = valid.value.placements.find(({ path }) => path[2] === "panel");
  assert.ok(panel?.bounds);
  assert.ok(panel.bounds.max.x - panel.bounds.min.x > 1);
  for (const [width, height, limit, axes] of [
    [0.75, 1, undefined, ["x"]], [1, 0.75, 2, ["y"]], [1, 1, 0.5, ["x"]],
    [0.75, 0.75, 0.5, ["x", "y"]],
  ] as const) {
    const declaration = input(width, height, limit);
    const result = compiler.environment.compile(declaration);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(result, fresh.environment.compile(declaration));
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ segments }) => segments.slice(-2)),
      axes.map((axis) => ["maxSize", axis]));
    assert.deepEqual(result.value.placements.find(({ path }) => path[2] === "panel")?.bounds, panel.bounds);
  }
  assert.deepEqual(compiler.environment.compile(input(1, 1)), valid);
});

test.each([8, 16])("assembles and draws a space of %i weighted models without weighing any of them", (count) => {
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  });
  const ids = Array.from({ length: count }, (_, i) => "block-" + i);
  const hall: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "hall", entries: [], space: {
      type: "space", id: "hall",
      places: ids.map((id, i) => ({
        name: id, frame: { xyz: [2 * i, 0, 0], xyzw: [0, 0, 0, 1] },
        use: { part: { type: "reference", target: "part-model", id } },
      })),
    },
  };
  assert.ok(compiler.replace([...ids.map((id) => cubeModel(id, 1)), hall]).success);
  const result = compiler.environment.compile("hall");
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  assert.equal(result.value.placements.length, count);
  const display = compiler.environment.display(result.value);
  assert.ok(display.success);
  assert.equal(display.value.length, count);
  const weighed = () => runs.filter((name) =>
    ["partModel.bodyMass", "partModel.finishMass", "partModel.mass"].includes(name));
  assert.deepEqual(weighed(), []);
  // The same observer sees the weighing that a mass request asks for.
  assert.ok(compiler.model.product({ target: "part-model", id: ids[0]! }, { type: "properties" }).success);
  assert.ok(weighed().includes("partModel.mass"));
});
