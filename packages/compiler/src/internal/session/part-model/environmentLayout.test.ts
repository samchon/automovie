import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModel,
  IAutoMoviePartModel,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import type { IAutoMovieCompilerFamilies } from "../../../session";
import { createStorage } from "../../test/createStorage";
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

function findingsOf(result: {
  readonly success: boolean;
  readonly errors?: readonly unknown[];
  readonly warnings?: readonly unknown[];
}): { readonly errors?: readonly unknown[]; readonly warnings?: readonly unknown[] } {
  return {
    ...(result.success ? {} : { errors: result.errors }),
    ...(result.warnings !== undefined && { warnings: result.warnings }),
  };
}

test.each(["b/c", "__proto__"])("checks each copy in the scaled template or the replacement selected by its literal key %s", (key) => {
  using compiler = new AutoMovieCompiler();
  const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
  const bay = (limit: number, shadow: boolean): IAutoMoviePartSpace => ({
    type: "space", id: "bay", bindings: { clearance: { dimension: "width" } },
    places: [{
      name: "shelf", frame: frame(0), use: {
        ...cubeModel("box", 1).root,
        slot: { demand: { maxSize: shadow
          ? { x: { dimension: "clearance" }, y: 1 }
          : { x: { dimension: "copyWidth" }, y: { dimension: "clearance" } } } },
        copies: [
          { key: "near", frame: frame(0), ...(!shadow && { values: { copyWidth: 1 } }) },
          { key: "far/end", frame: frame(2), values: shadow ? { clearance: limit } : { copyWidth: limit } },
        ],
      },
    }],
  });
  const hall = (limit: number, shadow: boolean): IAutoMovieEnvironmentDeclaration => ({
    type: "environment", id: "hall", entries: [],
    space: {
      type: "space", id: "aisle", places: [],
      draw: { family: "aisle", units: { width: "m" }, fixed: { width: 1 } },
      children: [{
        name: "row", scale: 2, space: bay(1, shadow), repeat: {
          keys: ["a", key, "d"],
          relation: { type: "grid", columns: 3, stepX: 10, stepZ: 10 },
          byKey: { [key]: { space: bay(limit, shadow) } },
        },
      }],
    },
  });
  // An enclosing binding wins over a same-name copy value. A separate
  // dimension lets the copy constrain x while the enclosing scope supplies y.
  for (const shadow of [true, false]) for (const limit of [1, 0.75, 1]) {
    const input = hall(limit, shadow);
    using fresh = new AutoMovieCompiler();
    const result = compiler.environment.compile(input);
    assert.deepEqual(result, fresh.environment.compile(input));
    assert.ok(result.value);
    assert.equal(result.value.placements.length, 6);
    assert.equal(result.success, shadow || limit === 1);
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

test("shared layouts follow content changes and keep direct world layouts separate", () => {
  const work = { lowers: 0, frames: 0 };
  const session = measuredSession(work);
  const compiler = session.open("");
  const keys = ["A", "B"];
  const bay = (width: number): IAutoMoviePartSpace => ({
    type: "space", id: "bay", places: [],
    layout: {
      type: "environment", id: "room", entries: [{
        type: "place", id: "case", place: { turn: { x: 0, y: 0.6, z: 0, w: 0.8 } },
        content: {
          type: "mass", height: 1,
          outline: { type: "rectangle", x: 0, z: 0, width, depth: 0.5 },
          finish: { color: "#805030", material: "wood" },
        },
      }],
    },
  });
  const hall = (widths: readonly number[], tilted: boolean): IAutoMovieEnvironmentDeclaration => ({
    type: "environment", id: "hall", entries: [],
    space: {
      type: "space", id: "hall", places: [], children: [{
        name: "wing",
        frame: tilted
          ? { xyz: [0, 0, 0], xyzw: [0.6, 0, 0, 0.8] }
          : { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        space: {
          type: "space", id: "wing", places: [], children: [{
            name: "row", space: bay(widths[0]!), repeat: {
              keys, relation: { type: "grid", columns: 2, stepX: 5, stepZ: 5 },
              byKey: { B: { space: bay(widths[1]!) } },
            },
          }],
        },
      }],
    },
  });
  const read = (widths: readonly number[], tilted = false): IAutoMovieCompiledEnvironment => {
    const input = hall(widths, tilted);
    assert.ok(session.database.submit("", [input]).success);
    using fresh = new AutoMovieCompiler();
    assert.ok(fresh.replace([input]).success);
    const result = compiler.environment.compile("hall");
    const reference = fresh.environment.compile("hall");
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    assert.deepEqual(result, reference);
    assert.ok(result.value && reference.value);
    assert.deepEqual(products(compiler, result.value), products(fresh, reference.value));
    assert.deepEqual(compiler.environment.display(result.value), fresh.environment.display(reference.value));
    return result.value;
  };
  try {
    const equal = read([2, 2]);
    assert.equal(work.lowers, 1);
    const changed = read([2, 3]);
    assert.equal(work.lowers, 2);
    const rowA = changed.placements.find(({ path }) => path[2] === "A")!;
    const rowB = changed.placements.find(({ path }) => path[2] === "B")!;
    assert.ok(rowA.bounds && rowB.bounds);
    assert.ok(rowB.bounds.max.x - rowB.bounds.min.x > rowA.bounds.max.x - rowA.bounds.min.x);
    const beforeDirect = work.lowers;
    const direct = read([2, 2], true);
    assert.equal(work.lowers, beforeDirect + 2);
    assert.equal(direct.placements.length, 2);
    assert.ok(equal.placements.length === 2);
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

test.each(["relation", "outline", "model"] as const)(
  "repeated layouts keep ordered %s findings through edit, recovery, undo and verified restore",
  async (fault) => {
    const target = "B/2";
    const keys = ["A", target];
    const location = (line: number) => ({ file: "market.ts", line, column: 4 });
    const market = (bad: boolean, line: number): IAutoMovieEnvironmentDeclaration => {
      const bay = (selected: boolean): IAutoMoviePartSpace => ({
        type: "space", id: "stall", places: [], location: location(selected ? line : 2),
        layout: furnishedBay(selected && bad ? fault : undefined),
      });
      return {
        type: "environment", id: "market", entries: [],
        space: {
          type: "space", id: "market", places: [], children: [{
            name: "row", space: bay(false), repeat: {
              keys, relation: { type: "grid", columns: 2, stepX: 24, stepZ: 24 },
              byKey: { [target]: { space: bay(true) } },
            },
          }],
        },
      };
    };
    const identity = () => ({
      productionDigest: "market", compilerDigest: "bundle",
      runtime: "node", platform: "win32", architecture: "x64",
    });
    const freshRead = (input: IAutoMovieEnvironmentDeclaration) => {
      using fresh = new AutoMovieCompiler();
      assert.ok(fresh.replace([input]).success);
      const result = fresh.environment.compile("market");
      assert.ok(result.value !== null);
      const shown = fresh.environment.display(result.value);
      assert.ok(shown.success);
      return { result, shown, products: products(fresh, result.value) };
    };
    const storage = createStorage();
    using compiler = new AutoMovieCompiler({ identity });
    const malformedInput = market(true, 11);
    assert.ok(compiler.replace([malformedInput]).success);
    const malformed = compiler.environment.compile("market");
    assert.ok(!malformed.success && malformed.errors.length > 0);
    assert.ok(malformed.value !== null);
    const freshMalformed = freshRead(malformedInput);
    assert.deepEqual(malformed, freshMalformed.result);
    assert.deepEqual(compiler.environment.display(malformed.value), freshMalformed.shown);
    assert.deepEqual(products(compiler, malformed.value), freshMalformed.products);
    const validInput = market(false, 8);
    assert.ok(compiler.replace([validInput]).success);
    const recovered = compiler.environment.compile("market");
    assert.ok(recovered.success);
    const freshRecovered = freshRead(validInput);
    assert.deepEqual(recovered, freshRecovered.result);
    assert.deepEqual(compiler.environment.display(recovered.value!), freshRecovered.shown);
    assert.deepEqual(products(compiler, recovered.value!), freshRecovered.products);
    assert.ok(compiler.replace([market(true, 11)]).success);
    const undone = compiler.environment.compile("market");
    assert.deepEqual(undone, malformed);
    assert.deepEqual(compiler.environment.display(undone.value!), freshMalformed.shown);
    assert.deepEqual(products(compiler, undone.value!), freshMalformed.products);

    const restoredRead = async (
      input: IAutoMovieEnvironmentDeclaration,
      expected: ReturnType<AutoMovieCompiler["environment"]["compile"]>,
      expectedFresh: ReturnType<typeof freshRead>,
      key: string,
    ) => {
      const firstRuns: string[] = [];
      using first = new AutoMovieCompiler({
        identity,
        observe({ type, name }) { if (type === "execute") firstRuns.push(name); },
      });
      assert.ok(first.replace([input]).success);
      const firstCalls = storage.calls.length;
      const stored = await first.keepResult({
        key: ["environment", "market", key],
        run: () => first.environment.compile("market"),
      }, storage);
      assert.ok(stored.value !== null);
      assert.equal(stored.value.type, "rebuilt");
      assert.equal(stored.success, expected.success);
      assert.deepEqual(stored.value.value, expected.value);
      assert.deepEqual(findingsOf(stored), findingsOf(expected));
      assert.deepEqual(first.environment.display(stored.value.value), expectedFresh.shown);
      assert.deepEqual(products(first, stored.value.value), expectedFresh.products);
      assert.ok(storage.calls.slice(firstCalls).includes("store"));
      assert.ok(firstRuns.length > 0);
      const runs: string[] = [];
      using restored = new AutoMovieCompiler({
        identity,
        observe({ type, name }) { if (type === "execute") runs.push(name); },
      });
      assert.ok(restored.replace([input]).success);
      const restoreCalls = storage.calls.length;
      const kept = await restored.keepResult({
        key: ["environment", "market", key],
        run: () => restored.environment.compile("market"),
      }, storage);
      assert.ok(kept.value !== null);
      assert.equal(kept.value.type, "restored");
      assert.equal(kept.success, expected.success);
      assert.deepEqual(kept.value.value, expected.value);
      assert.deepEqual(findingsOf(kept), findingsOf(expected));
      assert.deepEqual(restored.environment.display(kept.value.value), expectedFresh.shown);
      assert.deepEqual(products(restored, kept.value.value), expectedFresh.products);
      const restoreTrace = storage.calls.slice(restoreCalls);
      assert.ok(restoreTrace.includes("read"));
      assert.ok(!restoreTrace.includes("store"));
      const opaque = new Set(["environment.place", "environment.solids", "environment.elements"]);
      assert.ok(runs.length > 0 && runs.every((name) => opaque.has(name)), JSON.stringify(runs));
      assert.ok(runs.length < firstRuns.length, `${runs.length} vs ${firstRuns.length}`);
    };
    await restoredRead(market(true, 11), malformed, freshMalformed, "malformed");
    await restoredRead(market(false, 8), recovered, freshRecovered, "valid");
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
  const countOf = (name: string): number => runs.filter((one) => one === name).length;
  const ids = Array.from({ length: count }, (_, i) => "block-" + i);
  const weightedCube = (id: string, kg: number): IAutoMoviePartModel => {
    const base: IAutoMoviePartModel = cubeModel(id, 1);
    const leaf = base.root.part;
    assert.ok(leaf?.type === "leaf");
    return { ...base, root: { ...base.root, part: {
      ...leaf, element: { ...leaf.element, weight: { type: "measured", kg } },
    } } };
  };
  const hall: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "hall", entries: [], space: {
      type: "space", id: "hall",
      places: ids.map((id, i) => ({
        name: id, frame: { xyz: [2 * i, 0, 0], xyzw: [0, 0, 0, 1] },
        use: { part: { type: "reference", target: "part-model", id } },
      })),
    },
  };
  assert.ok(compiler.replace([...ids.map((id) => weightedCube(id, 2)), hall]).success);
  const result = compiler.environment.compile("hall");
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  assert.equal(result.value.placements.length, count);
  const display = compiler.environment.display(result.value);
  assert.ok(display.success);
  assert.equal(display.value.length, count);
  const drawnExtent = (model: IAutoMovieModel): { min: [number, number, number]; max: [number, number, number] } => {
    const min: [number, number, number] = [Infinity, Infinity, Infinity];
    const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    const include = (x: number, y: number, z: number): void => {
      min[0] = Math.min(min[0], x); min[1] = Math.min(min[1], y); min[2] = Math.min(min[2], z);
      max[0] = Math.max(max[0], x); max[1] = Math.max(max[1], y); max[2] = Math.max(max[2], z);
    };
    for (const part of model.parts) {
      const transform = part.transform;
      assert.ok(transform === null ||
        (transform.translation.x === 0 && transform.translation.y === 0 && transform.translation.z === 0 &&
          transform.rotation.x === 0 && transform.rotation.y === 0 && transform.rotation.z === 0 &&
          transform.rotation.w === 1 && transform.scale.x === 1 && transform.scale.y === 1 && transform.scale.z === 1));
      const geometry = part.geometry;
      if (geometry.type === "primitive" && geometry.shape.type === "box") {
        const { width, height, depth } = geometry.shape;
        include(-width / 2, -height / 2, -depth / 2);
        include(width / 2, height / 2, depth / 2);
      } else if (geometry.type === "mesh") {
        const positions = geometry.mesh.positions;
        assert.ok(positions.length > 0);
        for (let i = 0; i < positions.length; i += 3)
          include(positions[i]!, positions[i + 1]!, positions[i + 2]!);
      } else {
        assert.fail(`Unexpected drawn geometry ${geometry.type}`);
      }
    }
    return { min, max };
  };
  for (const [index, placement] of result.value.placements.entries()) {
    assert.deepEqual(placement.path, [ids[index]!]);
    assert.equal(placement.id, "hall/" + ids[index]!);
    assert.ok(nclose(placement.frame.position.x, 2 * index, 1e-12));
    assert.ok(nclose(placement.frame.position.y, 0, 1e-12));
    assert.ok(nclose(placement.frame.position.z, 0, 1e-12));
    assert.ok(placement.bounds);
    assert.ok(nclose(placement.bounds.min.x, 2 * index - 0.5, 1e-12));
    assert.ok(nclose(placement.bounds.max.x, 2 * index + 0.5, 1e-12));
    assert.ok(nclose(placement.bounds.min.y, -0.5, 1e-12));
    assert.ok(nclose(placement.bounds.max.y, 0.5, 1e-12));
    assert.ok(nclose(placement.bounds.min.z, -0.5, 1e-12));
    assert.ok(nclose(placement.bounds.max.z, 0.5, 1e-12));
    const drawn: IAutoMovieCompilerEnvironment.IDraw = display.value[index]!;
    assert.equal(drawn.placement, placement.id);
    assert.equal(drawn.model.id, ids[index]!);
    assert.equal(drawn.model.name, ids[index]!);
    assert.equal(drawn.model.parts.length, 1);
    assert.equal(drawn.model.parts[0]!.material, drawn.model.materials[0]?.id);
    assert.ok(drawn.model.parts[0]!.material !== null);
    const extent = drawnExtent(drawn.model);
    assert.deepEqual(extent.min.map((value) => nclose(value, -0.5, 1e-12)), [true, true, true]);
    assert.deepEqual(extent.max.map((value) => nclose(value, 0.5, 1e-12)), [true, true, true]);
  }
  const weighed = () => runs.filter((name) =>
    ["partModel.bodyMass", "partModel.finishMass", "partModel.mass"].includes(name));
  assert.deepEqual(weighed(), []);
  // The same observer sees the weighing that a mass request asks for, for one cube alone.
  const beforeMass = runs.length;
  const properties = compiler.model.product({ target: "part-model", id: ids[0]! }, { type: "properties" });
  assert.ok(properties.success && properties.value !== null);
  assert.ok(nclose(properties.value.mass, 2, 1e-12));
  assert.deepEqual(
    [properties.value.centerOfMass.x, properties.value.centerOfMass.y, properties.value.centerOfMass.z]
      .map((value) => nclose(value, 0, 1e-12)),
    [true, true, true],
  );
  const { xx, yy, zz, xy, xz, yz } = properties.value.inertia;
  for (const diagonal of [xx, yy, zz]) assert.ok(nclose(diagonal, 1 / 3, 1e-12), String(diagonal));
  for (const cross of [xy, xz, yz]) assert.ok(nclose(cross, 0, 1e-12), String(cross));
  assert.equal(countOf("partModel.mass"), 1);
  assert.equal(countOf("partModel.finishMass"), 1);
  assert.equal(countOf("partModel.bodyMass"), 0);
  assert.ok(runs.length > beforeMass);
  const afterMass = runs.length;
  const repeated = compiler.model.product({ target: "part-model", id: ids[0]! }, { type: "properties" });
  assert.deepEqual(repeated, properties);
  assert.equal(runs.length, afterMass);
  assert.deepEqual(compiler.environment.display(result.value), display);
  assert.deepEqual(compiler.environment.compile("hall"), result);

  // A same-session mass-only edit reuses shapes, keeps drawing data and weighs nothing.
  assert.ok(compiler.parts.replace(ids.map((id, index) => weightedCube(id, index === 0 ? 3 : 2))).success);
  runs.length = 0;
  const changedHall = compiler.environment.compile("hall");
  assert.ok(changedHall.success, JSON.stringify(changedHall.success || changedHall.errors));
  assert.deepEqual(findingsOf(changedHall), findingsOf(result));
  const changedDisplay = compiler.environment.display(changedHall.value);
  assert.ok(changedDisplay.success);
  assert.deepEqual(findingsOf(changedDisplay), findingsOf(display));
  const drawingData = (draws: typeof display.value) => draws.map(({ placement, model }) => ({
    placement, id: model.id, name: model.name, materials: model.materials, parts: model.parts,
  }));
  assert.deepEqual(drawingData(changedDisplay.value), drawingData(display.value));
  const placementData = (placements: typeof result.value.placements) => placements.map(({
    id, path, frame, bounds, iterations,
  }) => ({ id, path, frame, bounds, iterations }));
  assert.deepEqual(placementData(changedHall.value.placements), placementData(result.value.placements));
  assert.equal(countOf("partModel.forms"), 0);
  assert.equal(countOf("partModel.drawing"), 0);
  assert.deepEqual(weighed(), []);
  runs.length = 0;
  const changedProperties = compiler.model.product({ target: "part-model", id: ids[0]! }, { type: "properties" });
  assert.ok(changedProperties.success && changedProperties.value !== null);
  assert.ok(nclose(changedProperties.value.mass, 3, 1e-12));
  assert.ok(nclose(changedProperties.value.inertia.xx, 1 / 2, 1e-12));
  assert.deepEqual(findingsOf(changedProperties), findingsOf(properties));
  assert.equal(countOf("partModel.mass"), 1);
  assert.equal(countOf("partModel.finishMass"), 1);
  assert.equal(countOf("partModel.bodyMass"), 0);
});
