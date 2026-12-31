import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentModelSource,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePartPlacement,
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";
import type { IPartModelSource } from "./IPartModelSource";
import { applySpaceSlots } from "./applySpaceSlots";
import { bindPartSpace } from "./bindPartSpace";
import { collectSpaceControlLimits } from "./collectSpaceControlLimits";
import { createSlotExtentCache } from "./createSlotExtentCache";

const CUBE: IAutoMoviePartUse = cubeModel("cube", 0.1).root;
const MODELS: IPartModelSource = {
  resolve: (id) => (id === "cube" || id === "saloon" ? CUBE : null),
  outline: () => ({ cyclic: false, draws: false }),
};

const CUBE_FRAME = { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const };

function cube(name: string, use: Partial<IAutoMoviePartUse> = {}): IAutoMoviePartPlacement.IFramed {
  return {
    name,
    frame: CUBE_FRAME,
    use: { part: { type: "reference", target: "part-model", id: "cube" }, ...use },
  };
}

describe("bindPartSpace AC26", () => {
  test("binds an outline replacement only at its literal station key", () => {
    using compiler = new AutoMovieCompiler();
    const model = (id: string): IAutoMoviePartUse => ({
      part: { type: "reference", target: "part-model", id },
    });
    const trial = (keys: readonly [string, ...string[]], size: number | undefined) => {
      const hall: IAutoMovieEnvironmentDeclaration = {
        type: "environment", id: "hall", entries: [{
          type: "place", id: "room", content: {
            type: "furnishing", room: { type: "size", width: 12, depth: 12 },
            pieces: [
              { id: "table", model: cubeModel("table", 2).root, relation: { type: "at", at: { x: 0, z: 0 } } },
              { id: "seat", model: model("small"), relation: {
                type: "outline", of: "table", keys, gap: 1, facing: "toward",
                byKey: { unused: model("missing"), ...(size !== undefined && { "A/B": model("large") }) },
              } },
            ],
          },
        }],
      };
      const models = size === undefined ? [] : [cubeModel("large", size)];
      assert.ok(compiler.replace([cubeModel("small", 0.2), ...models, hall]).success);
      const result = compiler.environment.compile("hall");
      assert.ok(result.success, JSON.stringify(result.success || result.errors));
      const seats = result.value.placements.filter(({ path }) => path[1] === "seat");
      assert.deepEqual(seats.map(({ path }) => path), keys.map((key) => ["room", "seat", key]));
      for (const { path, frame } of seats) {
        const height = path[2] === "A/B" && size !== undefined ? size : 0.2;
        assert.ok(Math.abs(frame.position.y - height / 2) < 1e-9);
      }
      return seats.map(({ frame }) => [frame.position.x, frame.position.z]);
    };
    const keys = ["A", "A/B", "location"] as const;
    const original = trial(keys, undefined);
    assert.deepEqual(trial(keys, 0.4), original);
    assert.deepEqual(trial(keys, 0.6), original);
    trial(["A/B", "location", "A"], 0.4);
    assert.deepEqual(trial(keys, undefined), original);
  });

  test("binds keyed furniture models by group and piece without treating keys as metadata", () => {
    using compiler = new AutoMovieCompiler();
    const model = (id: string): IAutoMoviePartUse => ({
      part: { type: "reference", target: "part-model", id },
    });
    const trial = (key: string, width: number) => {
      const layout: IAutoMovieEnvironmentDeclaration = {
        type: "environment", id: "store", entries: [{
          type: "place", id: "lockers", content: {
            type: "furnishing", room: { type: "size", width: 12, depth: 6 },
            rows: [{
              id: "bank", keys: ["first", key, "last"], lead: "cabinet", wall: "-z", gap: 0.2,
              pieces: [{ id: "cabinet", model: model("regular"), relation: { type: "at", at: { x: 0, z: 0 } } }],
              byKey: { [key]: { cabinet: model("wide") }, unused: { cabinet: model("missing") } },
            }],
          },
        }],
      };
      assert.ok(compiler.replace([cubeModel("regular", 1), cubeModel("wide", width), layout]).success);
      const built = compiler.environment.compile("store");
      assert.ok(built.success, JSON.stringify(built.success ? null : built.errors));
      const boxes = built.value.placements.filter(({ path }) => path.length === 2);
      assert.deepEqual(boxes.map(({ path }) => path[1]), ["bank-first", "bank-" + key, "bank-last"]);
      return boxes.map(({ frame }) => frame.position.x);
    };
    for (const key of ["one/two", "location", "__proto__", "constructor"]) {
      const before = trial(key, 1.4);
      const after = trial(key, 1.8);
      assert.equal(after[0], before[0]);
      assert.ok(Math.abs(Math.abs(after[2]! - before[2]!) - 0.4) < 1e-9);
      assert.deepEqual(trial(key, 1.4), before);
    }
  });

  test.each([8, 16])("binds %i keyed root copies before resolving references or drawing", (count) => {
    const copies = Array.from({ length: count }, (_, i) => ({
      key: "key/" + i, frame: CUBE_FRAME, values: { size: i + 1 }, seed: 10 + i,
    }));
    const seen: string[] = [];
    const bound = bindPartSpace({
      type: "space", id: "room",
      places: [
        cube("row", { copies, values: { size: 90 } }),
        cube("empty", { copies: [] }),
        cube("bad", { copies: [{ key: "x", frame: CUBE_FRAME, seed: 0.5 }] }),
      ],
    }, {
      resolve(id) { seen.push(id); return CUBE; },
      outline: () => ({ cyclic: false, draws: true }),
    });
    assert.equal(seen.length, count + 1);
    assert.deepEqual(bound.errors.map(({ segments }) => segments), [["places", 2, "use", "copies", 0, "seed"]]);
    assert.equal(bound.referenceAt([JSON.stringify(["row"])]), undefined);
    for (const [i, { key, seed }] of copies.entries()) {
      const path = [JSON.stringify(["row", key])];
      assert.ok(bound.copyAt(path));
      assert.equal(bound.copyAt(path)?.copies, undefined);
      assert.deepEqual(bound.referenceAt(path)?.given, { values: { size: i + 1 }, seed, units: {} });
      assert.equal(bound.referenceAt([JSON.stringify(["row/" + key])]), undefined);
    }
  });

  test.each([8, 16])("replaces one of %i keyed places and keeps its assembly through frame edits", (count) => {
    const runs: string[] = [];
    using live = new AutoMovieCompiler({
      observe({ name, type }) { if (type === "execute") runs.push(name); },
    });
    using cold = new AutoMovieCompiler({ capacity: 0 });
    for (const compiler of [live, cold]) assert.ok(compiler.parts.replace([cubeModel("cube", 0.1)]).success);
    const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
    const scene = (x: number, index: number): IAutoMoviePartScene => ({
      space: { type: "space", id: "house", places: [], children: [{
        name: "wing", frame: frame(x), space: {
          type: "space", id: "inner", places: [{
            name: "row", frame: frame(2), use: {
              ...CUBE, copies: Array.from({ length: count }, (_, i) => ({ key: "key/" + i, frame: frame(i) })),
            },
          }],
        },
      }] },
      bodies: [{
        id: "box", fixed: true, rig: { type: "reference", target: "part-model", id: "cube" },
        replaces: { path: ["wing", "row", "key/" + index], iterations: [] },
      }],
      bindings: [], attachments: [], statements: [], seconds: 1, body: "box",
      request: { ports: ["middle"], controls: [] },
    });
    const first = live.parts.scene(scene(0, 0));
    assert.ok(first.success, JSON.stringify(first.success ? [] : first.errors));
    try {
      const held = first.value.world("box", 0);
      assert.ok(held.success);
      assert.deepEqual(held.value.frame.xyz, [2, 0, 0]);
      for (const [x, i] of [[10, 0], [10, count - 1], [0, 0]] as const) {
        const next = live.parts.scene(scene(x, i));
        const fresh = cold.parts.scene(scene(x, i));
        assert.ok(next.success && fresh.success);
        try {
          const world = next.value.world("box", 1);
          assert.deepEqual(world, fresh.value.world("box", 1));
          assert.ok(world.success);
          assert.deepEqual(world.value.frame.xyz, [x + 2 + i, 0, 0]);
          assert.deepEqual(first.value.world("box", 0), held);
        } finally {
          next.value.close();
          fresh.value.close();
        }
      }
      assert.equal(runs.filter((name) => name === "partModel.assembleUse").length, 1);
      assert.equal(runs.filter((name) => name === "partModel.space").length, 3);
    } finally {
      first.value.close();
    }
  });

  test.each([2, 4])("keeps slash names distinct from %i child paths in both binding tables", (count) => {
    const placed = (name: string, size: number) => cube(name, {
      part: {
        type: "assembly", base: "pin", joins: {},
        uses: { pin: { ...cube("").use, copies: [{ key: "a", values: { size } }] } },
      },
    });
    const labels = Array.from({ length: count }, (_, i) => String(i));
    const bound = bindPartSpace({
      type: "space", id: "all",
      places: labels.map((label, i) => placed(`${label}/b`, i)),
      children: labels.map((name, i) => ({
        name, frame: cube("").frame,
        space: { type: "space", id: name, places: [placed("b", i + count)] },
      })),
    }, MODELS);
    assert.deepEqual(bound.errors, []);
    for (const [i, label] of labels.entries()) {
      for (const [key, size] of [[[`${label}/b`], i], [[label, "b"], i + count]] as const) {
        const path = [JSON.stringify(key), "pin[a]"];
        assert.ok(bound.copyAt(path));
        assert.deepEqual(bound.referenceAt(path)?.given?.values, { size });
      }
    }
  });

  test.each([8, 16])("retains descendant bindings under %i repeated booths", (count) => {
    const keys = Array.from({ length: count }, (_, index) => "stall/" + index);
    const cabinet: IAutoMoviePartSpace = {
      type: "space", id: "cabinet", places: [cube("crate", { scale: 2 })],
    };
    const booth: IAutoMoviePartSpace = {
      type: "space", id: "booth", places: [],
      children: [{ name: "cabinet", frame: CUBE_FRAME, space: cabinet }],
    };
    const invalid: IAutoMoviePartSpace = {
      type: "space", id: "unused", places: [cube("absent", {
        part: { type: "reference", target: "part-model", id: "absent" },
      })],
    };
    const bind = (active: string[], overrideAll: boolean) => {
      const reads: string[] = [];
      const bound = bindPartSpace({
        type: "space", id: "market", places: [],
        children: [{
          name: "row", space: overrideAll ? invalid : booth,
          repeat: {
            keys: active, relation: { type: "grid", columns: 4, stepX: 3, stepZ: 3 },
            byKey: {
              stale: { space: invalid },
              ...Object.fromEntries((overrideAll ? active : []).map((key) => [key, { space: booth }])),
            },
          },
        }],
      }, {
        ...MODELS,
        resolve(id) {
          reads.push(id);
          return id === "cube" ? CUBE : null;
        },
      });
      assert.deepEqual(bound.errors, []);
      assert.deepEqual(reads, active.length ? ["cube"] : []);
      return bound;
    };
    const assertMember = (bound: ReturnType<typeof bind>, key: string, active: boolean) => {
      const path = ["row", key, "cabinet", "crate"];
      assert.equal(bound.scaleAt(path), active ? 2 : undefined);
      assert.equal(bound.referenceAt([JSON.stringify(path)]) !== undefined, active);
    };
    const first = bind(keys, false);
    for (const key of keys) assertMember(first, key, true);
    const reversed = bind(keys.slice(1).reverse(), true);
    assertMember(reversed, keys[0]!, false);
    for (const key of keys.slice(1)) assertMember(reversed, key, true);
    assertMember(bind([], true), keys[0]!, false);
    assertMember(first, keys[0]!, true);
    assertMember(bind(keys, false), keys[0]!, true);
  });

  test.each(["b", "null"])("keeps a repeated template child separate from the member key %s", (key) => {
    const room = (span: number): IAutoMoviePartSpace => ({
      type: "space", id: "room", values: { span },
      places: [cube("box", {
        bindings: { size: { dimension: "span" } },
        slot: { demand: { maxSize: { x: 1 } } },
      })],
    });
    const relation = { type: "grid", columns: 2, stepX: 10, stepZ: 10 } as const;
    const template: IAutoMoviePartSpace = {
      type: "space", id: "template", places: [],
      children: [{ name: key, frame: CUBE_FRAME, scale: 3, space: room(4) }],
    };
    for (const keys of [["a", key], [key, "a"], ["a"], ["a", key]]) {
      const bound = bindPartSpace({
        type: "space", id: "market", places: [],
        children: [{
          name: "wing", repeat: { keys: ["west", "east"], relation },
          space: {
            type: "space", id: "wing", places: [],
            children: [{
              name: "row", space: template, scale: 2,
              repeat: { keys, relation, byKey: { [key]: { space: room(7) } } },
            }],
          },
        }],
      }, MODELS);
      assert.deepEqual(bound.errors, []);
      assert.deepEqual(bound.warnings, []);
      const row = bound.space.children![0]!.space.children![0]!;
      const nested = row.space.children![0]!.space;
      assert.equal(nested.places[0]!.use.slot?.demand?.maxSize?.x, 6);
      const active = keys.includes(key);
      if (active) {
        const override = row.repeat?.byKey?.[key]?.space;
        assert.equal(override?.places[0]!.use.slot?.demand?.maxSize?.x, 2);
      }
      for (const wing of ["west", "east"]) {
        const path = ["wing", wing, "row"];
        const child = [...path, "a", key, "box"];
        const member = [...path, key, "box"];
        assert.equal(bound.scaleAt(child), 6);
        assert.equal(bound.scaleAt(member), active ? 2 : undefined);
        const a = bound.referenceAt([JSON.stringify(child)]);
        const b = bound.referenceAt([JSON.stringify(member)]);
        assert.equal(a?.given?.values.size, 4);
        assert.equal(b?.given?.values.size, active ? 7 : undefined);
        const source = ["children", 0, "space", "children", 0];
        assert.deepEqual(a?.at, [...source, "space", "children", 0, "space", "places", 0, "use", "part"]);
        assert.deepEqual(b?.at, active
          ? [...source, "repeat", "byKey", key, "space", "places", 0, "use", "part"]
          : undefined);
      }
    }
  });

  test.each([false, true])("resolves the seat mount before dependent anchors (bound ports %s)", (bound) => {
    using retained = new AutoMovieCompiler();
    for (const reference of [false, true]) {
      for (const [height, mounted, turned] of [
        [0.8, true, false], [0.8, false, false], [1.2, true, true], [0.8, true, false],
      ] as const) {
        const part: IAutoMoviePart = {
          type: "leaf",
          element: { shape: { type: "box", width: 0.65, height, depth: 0.4 }, weight: { type: "measured", kg: 8 } },
          ports: {
            foot: {
              frame: { ...CUBE_FRAME, xyz: [0, bound ? { operator: "/", left: height, right: -2 } : -height / 2, 0] },
              accepts: "base",
            },
            top: {
              frame: { ...CUBE_FRAME, xyz: [0, bound ? { operator: "/", left: height, right: 2 } : height / 2, 0] },
              accepts: "support",
            },
          },
        };
        const seat: IAutoMoviePartModel = { type: "part-model", id: "seat", root: { part } };
        const hall: IAutoMovieEnvironmentDeclaration = {
          type: "environment", id: "hall", entries: [],
          space: {
            type: "space", id: "room", places: [{
              name: "seat", frame: turned ? { ...CUBE_FRAME, xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } : CUBE_FRAME,
              use: {
                part: reference ? { type: "reference", target: "part-model", id: "seat" } : part,
                ...(mounted && { slot: { demand: { mount: "base" }, names: { ports: { base: "foot", surface: "top" } } } }),
              },
            }],
            stations: [{ id: "sit", anchor: ["seat", mounted ? "surface" : "top"] }],
          },
        };
        const read = (compiler: AutoMovieCompiler) => {
          assert.ok(compiler.replace([seat, hall]).success);
          const layout = compiler.environment.compile("hall");
          assert.ok(layout.success, JSON.stringify(layout.success ? [] : layout.errors));
          const use = compiler.environment.anchor({ environment: "hall", path: ["sit", "use"] });
          assert.ok(use.success, JSON.stringify(use.success ? [] : use.errors));
          const placed = layout.value.placements[0]!;
          return [placed.frame.position.y, placed.bounds?.max.y, use.value.frame.position.y];
        };
        using fresh = new AutoMovieCompiler();
        const top = mounted ? height : height / 2;
        assert.deepEqual(read(retained), [mounted ? height / 2 : 0, top, top]);
        assert.deepEqual(read(fresh), [mounted ? height / 2 : 0, top, top]);
      }
    }
  });

  test.each([false, true])("enforces the exact slot maximum and keeps the filling drawable (outline span %s)", (span) => {
    using compiler = new AutoMovieCompiler();
    const part: IAutoMoviePart = {
      type: "leaf",
      ports: {},
      element: { shape: { type: "box", width: 1, height: 1, depth: 1 }, weight: { type: "measured", kg: 1 } },
    };
    const check = (x: number) => {
      const width = span ? {
        operator: "-" as const,
        left: { operator: "max" as const, left: -x / 2, right: x / 2 },
        right: { operator: "min" as const, left: x / 2, right: -x / 2 },
      } : x;
      const result = compiler.environment.compile({
        type: "environment", id: "room", entries: [],
        space: { type: "space", id: "inside", places: [
          { name: "item", frame: CUBE_FRAME, use: { part, slot: { demand: { maxSize: { x: width } } } } },
        ] },
      });
      assert.ok(result.value);
      assert.equal(result.value.placements.length, 1);
      assert.equal(compiler.environment.display(result.value).value?.length, 1);
      assert.equal(result.success, x >= 1);
      if (!result.success) {
        const fault = result.errors.find((item) => item.segments.at(-1) === "x");
        assert.ok(fault?.reason.includes("1 m") && fault.reason.includes(String(x)));
      }
    };
    for (const x of [1, 1 + Number.EPSILON, 1 - 2 ** -53, 1 - 2 ** -31, 1 - 2 ** -24, 1]) check(x);
  });

  test("binds one declared space once and keeps its copies one object", () => {
    let reads: number = 0;
    const place = cube("plain");
    const counted = {
      ...place,
      get use(): IAutoMoviePartUse {
        ++reads;
        return place.use;
      },
    };
    const inner: IAutoMoviePartSpace = { type: "space", id: "inner", places: [counted] };
    const frame = place.frame;
    const cost = (copies: number): number => {
      reads = 0;
      const { space, errors } = bindPartSpace(
        {
          type: "space",
          id: "outer",
          places: [],
          children: Array.from({ length: copies }, (_, i) => ({ name: `c${i}`, frame, space: inner })),
        },
        MODELS,
      );
      assert.deepEqual(errors, []);
      assert.equal(new Set(space.children!.map((child) => child.space)).size, 1);
      return reads;
    };
    const once: number = cost(1);
    assert.ok(once > 0);
    assert.equal(cost(4), once);
  });

  test("knows by the path of each copy which occurrence has values of its own", () => {
    const rows = [{ key: "a" }, { key: "b", values: { size: 2 } }];
    const { referenceAt, copyAt, errors } = bindPartSpace(
      saloonRooms({
        places: [
          cube("plain"),
          cube("own", { values: { size: 1 } }),
          cube("group", {
            part: { type: "assembly", base: "one", joins: {}, uses: { one: { ...cube("").use, copies: rows } } },
          }),
        ],
      }),
      MODELS,
    );
    assert.deepEqual(errors, []);
    for (const child of ["r0", "r1"]) {
      assert.deepEqual(referenceAt([JSON.stringify([child, "own"])])?.given?.values, { size: 1 });
      for (const path of [["plain"], ["wing", "ground", "saloon"]]) {
        const found = referenceAt([JSON.stringify([child, ...path])]);
        assert.ok(found);
        assert.equal(found.given, undefined);
      }
      const group = JSON.stringify([child, "group"]);
      assert.ok(copyAt([group, "one[a]"]));
      assert.equal(referenceAt([group, "one[a]"])!.given, undefined);
      assert.deepEqual(referenceAt([group, "one[b]"])?.given?.values, { size: 2 });
    }
    assert.equal(referenceAt([JSON.stringify(["own"])]), undefined);
    assert.equal(copyAt([JSON.stringify(["r0", "group"]), "one[c]"]), undefined);
  });

  test("tells of a fault where the space states it, and ends in a space within itself", () => {
    const children: IAutoMoviePartSpace.IChild[] = [];
    const looped: IAutoMoviePartSpace = {
      type: "space",
      id: "looped",
      places: [
        cube("sound"),
        cube("unseeded", {
          draw: {
            family: "cube",
            units: { size: "m" },
            bands: {
              size: {
                minimum: 0.1,
                maximum: 0.2,
                unit: "m",
                source: { type: "estimate", reason: "test fixture" },
              },
            },
          },
        }),
      ],
      children,
    };
    children.push({ name: "in", frame: cube("").frame, space: looped });
    const { errors, warnings } = bindPartSpace(
      { type: "space", id: "outer", places: [], children },
      MODELS,
    );
    assert.deepEqual(errors, []);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0]!.kind, "missing");
    assert.deepEqual(warnings[0]!.segments.slice(0, 6), ["children", 0, "space", "places", 1, "use"]);
  });

  test("keeps a slash-named placement distinct from a multi-segment opening path in binding tables", () => {
    const space: IAutoMoviePartSpace = {
      type: "space",
      id: "hall",
      places: [cube("wing/ground/saloon", { values: { size: 0.4 } })],
      openings: [{
        path: ["wing", "ground", "saloon"],
        mount: "middle",
        cut: [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]],
        controls: [],
        use: { part: { type: "reference", target: "part-model", id: "saloon" }, values: { size: 0.9 } },
      }],
    };
    const bound = bindPartSpace(space, MODELS);
    assert.deepEqual(bound.errors, []);
    assert.deepEqual(bound.referenceAt([JSON.stringify(["wing/ground/saloon"])])?.given?.values, { size: 0.4 });
    assert.deepEqual(bound.referenceAt([JSON.stringify(["wing", "ground", "saloon"])])?.given?.values, { size: 0.9 });

    // Shared compiler consumer proof: a slash-named placement beside a multi-segment opening
    // path compiles and computes passage cleanly without colliding on internal path keys.
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([saloonModel(), cubeModel("cube", 0.2)]).success);
    const baseRooms = saloonRooms();
    const withSlashPlace: IAutoMoviePartSpace = {
      ...baseRooms,
      places: [
        {
          name: `r1/${SALOON.join("/")}`,
          frame: { xyz: [10, 1, 2], xyzw: [0, 0, 0, 1] },
          use: { part: { type: "reference", target: "part-model", id: "cube" } },
        },
      ],
    };
    const passage = compiler.parts.passage(withSlashPlace, ["r1", ...SALOON], { left: 90, right: -90 });
    assert.ok(passage.success, JSON.stringify(passage.success ? [] : passage.errors));
    assert.ok(passage.value.length > 0);
  });

  test("maps the names of a filling to its slot", () => {
    const portAt = (x: number, y: number, z: number, accepts: "base" | "support" | "both" = "both") => ({
      frame: { xyz: [x, y, z] as const, xyzw: [0, 0, 0, 1] as const },
      accepts,
    });
    const cameraPart: IAutoMoviePart = {
      type: "assembly",
      base: "body",
      uses: {
        body: {
          part: {
            type: "leaf",
            element: { shape: { type: "box", width: 0.2, height: 0.12, depth: 0.15 }, weight: { type: "measured", kg: 1 } },
            ports: { tripod_screw: portAt(0, -0.06, 0, "base"), lensPivot: portAt(0, 0, 0.075) },
            sites: { lens_front: { frame: { xyz: [0, 0, 0.08], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
          },
        },
        ring: {
          part: {
            type: "leaf",
            element: { shape: { type: "box", width: 0.06, height: 0.06, depth: 0.04 }, weight: { type: "measured", kg: 0.1 } },
            ports: { hub: portAt(0, 0, 0) },
          },
        },
      },
      joins: {
        zoom_ring: {
          type: "hinge",
          from: { use: "body", name: "lensPivot" },
          to: { use: "ring", name: "hub" },
          range: [0, 90],
        },
      },
      ports: { tripod_screw: { use: "body", name: "tripod_screw" } },
      sites: { lens_front: { use: "body", name: "lens_front" } },
      controls: { zoom_ring: { joint: "zoom_ring" } },
    };

    const lampPart: IAutoMoviePart = {
      type: "leaf",
      element: { shape: { type: "box", width: 0.2, height: 0.3, depth: 0.2 }, weight: { type: "measured", kg: 1 } },
      ports: { plug: portAt(0, -0.15, 0, "base"), hook: portAt(0, 0.15, 0, "base") },
    };

    const slidingDoorPart: IAutoMoviePart = {
      type: "assembly",
      base: "frame",
      uses: {
        frame: {
          part: {
            type: "leaf",
            element: { shape: { type: "box", width: 0.1, height: 2, depth: 0.1 }, weight: { type: "measured", kg: 2 } },
            ports: { mount: portAt(0, 0, 0, "base"), rail: portAt(0.05, 0, 0) },
          },
        },
        panel: {
          part: {
            type: "leaf",
            element: { shape: { type: "box", width: 0.8, height: 2, depth: 0.05 }, weight: { type: "measured", kg: 5 } },
            ports: { slider: portAt(0, 0, 0) },
          },
        },
      },
      joins: {
        open: {
          type: "slide",
          from: { use: "frame", name: "rail" },
          to: { use: "panel", name: "slider" },
          range: [0, 0.8],
        },
      },
      ports: { mount: { use: "frame", name: "mount" } },
      controls: { open: { joint: "open" } },
    };

    const rectSeat: IAutoMoviePart = {
      type: "leaf",
      element: { shape: { type: "box", width: 0.65, height: 0.45, depth: 0.40 }, weight: { type: "measured", kg: 4 } },
      ports: { foot: portAt(0, -0.225, 0, "base") },
      sites: { sit: { frame: { xyz: [0, 0.225, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    };

    const models: readonly IAutoMoviePartModel[] = [
      { type: "part-model", id: "camera", root: { part: cameraPart } },
      { type: "part-model", id: "lamp", root: { part: lampPart } },
      { type: "part-model", id: "sliding-door", root: { part: slidingDoorPart } },
      { type: "part-model", id: "seat-65x40", root: { part: rectSeat } },
      cubeModel("actor", 0.1),
    ];

    const sceneFor = (space: IAutoMoviePartSpace): IAutoMoviePartScene => ({
      space,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: [{
        id: "actor",
        fixed: true,
        rig: { type: "reference", target: "part-model", id: "actor" },
        start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
      body: "actor",
      seconds: 1,
      bindings: [],
      attachments: [],
      statements: [],
      request: { ports: [], controls: [] },
    });

    const executed: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    assert.ok(compiler.parts.replace(models).success);

    // 1. Camera with explicit name map (mount -> tripod_screw, view -> lens_front, zoom -> zoom_ring)
    //    satisfies name-only slot demand through AutoMovieCompiler and mounts at tripod_screw.
    const cameraSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "studio",
      places: [{
        name: "tripod",
        frame: { xyz: [1, 1.2, 0], xyzw: [0, 0, 0, 1] },
        use: {
          part: { type: "reference", target: "part-model", id: "camera" },
          slot: {
            demand: {
              mount: "mount",
              ports: { mount: { accepts: "base" } },
              sites: { view: { surface: "point" } },
              controls: { zoom: { unit: "degrees" } },
            },
            names: {
              ports: { mount: "tripod_screw" },
              sites: { view: "lens_front" },
              controls: { zoom: "zoom_ring" },
            },
          },
        },
      }],
    };
    const camPlay = compiler.parts.scene(sceneFor(cameraSpace));
    assert.ok(camPlay.success, JSON.stringify(camPlay.success ? null : camPlay.errors));
    camPlay.value.close();

    // 2. Lamp with only `plug` and `hook` must NOT match `mount` by similarity; reports published ports and stands.
    const lampSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "ceiling",
      places: [{
        name: "pendant",
        frame: { xyz: [0, 2, 0], xyzw: [0, 0, 0, 1] },
        use: {
          part: { type: "reference", target: "part-model", id: "lamp" },
          slot: { demand: { mount: "mount" } },
        },
      }],
    };
    const lampPlay = compiler.parts.scene(sceneFor(lampSpace));
    assert.equal(lampPlay.success, false);
    assert.equal(lampPlay.value, null);
    assert.ok(lampPlay.motion !== undefined, "Failed slot mount must still return drawable motion");
    assert.equal(lampPlay.errors.length, 1, JSON.stringify(lampPlay.errors));
    assert.ok(
      lampPlay.errors[0]!.reason.includes("mount") &&
        lampPlay.errors[0]!.reason.includes("plug") &&
        lampPlay.errors[0]!.reason.includes("hook"),
      JSON.stringify(lampPlay.errors[0]),
    );

    // 3. Door slot demanding control `open` in degrees refuses a control in metres.
    const doorSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "entry",
      places: [{
        name: "doorSlot",
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        use: {
          part: { type: "reference", target: "part-model", id: "sliding-door" },
          slot: {
            demand: {
              mount: "mount",
              controls: { open: { unit: "degrees" } },
            },
          },
        },
      }],
    };
    const doorPlay = compiler.parts.scene(sceneFor(doorSpace));
    assert.equal(doorPlay.success, false);
    assert.equal(doorPlay.errors.length, 1, JSON.stringify(doorPlay.errors));
    assert.ok(
      doorPlay.errors[0]!.reason.includes("open") &&
        doorPlay.errors[0]!.reason.includes("degrees"),
      JSON.stringify(doorPlay.errors[0]),
    );

    // 4. Size table on 0.65 x 0.40 m seat:
    //    - unturned against 0.60 m -> fails with 0.65 and 0.60 in one finding (and stands)
    //    - unturned against 0.70 m -> passes
    //    - turned 90 deg against 0.60 m -> passes with 0.40 m
    const seatSlotSpace = (
      id: string,
      maxWidth: number,
      turned90: boolean,
    ): IAutoMoviePartSpace => ({
      type: "space",
      id,
      places: [{
        name: "seat",
        frame: {
          xyz: [0, 0, 0],
          xyzw: turned90 ? [0, Math.SQRT1_2, 0, Math.SQRT1_2] : [0, 0, 0, 1],
        },
        use: {
          part: { type: "reference", target: "part-model", id: "seat-65x40" },
          slot: {
            demand: {
              mount: "mount",
              sites: { seat: { surface: "point" } },
              maxSize: { x: maxWidth },
            },
            names: { ports: { mount: "foot" }, sites: { seat: "sit" } },
          },
        },
      }],
    });
    const tooWide = compiler.parts.scene(sceneFor(seatSlotSpace("narrow", 0.60, false)));
    assert.equal(tooWide.success, false);
    assert.ok(tooWide.motion !== undefined);
    assert.equal(tooWide.errors.length, 1, JSON.stringify(tooWide.errors));
    assert.equal(tooWide.errors[0]!.kind, "range");
    assert.ok(
      tooWide.errors[0]!.reason.includes("0.65") && tooWide.errors[0]!.reason.includes("0.6"),
      JSON.stringify(tooWide.errors[0]),
    );

    const wideEnough = compiler.parts.scene(sceneFor(seatSlotSpace("wide", 0.70, false)));
    assert.ok(wideEnough.success, JSON.stringify(wideEnough.success ? null : wideEnough.errors));
    wideEnough.value.close();

    const turnedFits = compiler.parts.scene(sceneFor(seatSlotSpace("turned", 0.60, true)));
    assert.ok(turnedFits.success, JSON.stringify(turnedFits.success ? null : turnedFits.errors));
    turnedFits.value.close();

    // 5. Work bound: 200 uses with equal geometry and equal relative rotation share 1 measurement
    //    while checking all 200 demands/name maps (100 pass at 0.70 m, 100 fail at 0.60 m);
    //    adding a second turn (90 deg) takes a 2nd measurement.
    const row200: IAutoMoviePartSpace = {
      type: "space",
      id: "row-200",
      places: Array.from({ length: 200 }, (_, i) => ({
        name: `s${i}`,
        frame: { xyz: [i, 0, 0] as const, xyzw: [0, 0, 0, 1] as const },
        use: {
          part: { type: "reference" as const, target: "part-model" as const, id: "seat-65x40" },
          slot: {
            demand: {
              mount: "mount",
              sites: { seat: { surface: "point" as const } },
              maxSize: { x: i % 2 === 0 ? 0.60 : 0.70 },
            },
            names: { ports: { mount: "foot" }, sites: { seat: "sit" } },
          },
        },
      })),
    };
    executed.splice(0);
    const batch200 = compiler.parts.scene(sceneFor(row200));
    assert.equal(batch200.success, false);
    assert.equal(batch200.errors.length, 100, "100 narrow slots must fail and 100 wide slots must pass");
    assert.equal(
      executed.filter((n) => n === "partModel.compile").length,
      0,
      "200 uses of already-compiled seat-65x40 must not re-compile geometry",
    );
    assert.equal(
      executed.filter((n) => n === "partModel.space").length,
      1,
      "200 uses in one space must resolve the space once",
    );

    const row201: IAutoMoviePartSpace = {
      type: "space",
      id: "row-201",
      places: [
        ...row200.places,
        {
          name: "turned90",
          frame: { xyz: [200, 0, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] },
          use: {
            part: { type: "reference", target: "part-model", id: "seat-65x40" },
            slot: {
              demand: {
                mount: "mount",
                sites: { seat: { surface: "point" } },
                maxSize: { x: 0.60 },
              },
              names: { ports: { mount: "foot" }, sites: { seat: "sit" } },
            },
          },
        },
      ],
    };
    const batch201 = compiler.parts.scene(sceneFor(row201));
    assert.equal(batch201.success, false);
    assert.equal(batch201.errors.length, 100, "Turned 90 deg slot passes at 0.40 m <= 0.60 m");

    // 6. Direct input-read work-count proof (zero workspace spies): instrument `part.geometry.mesh`
    //    on real compiled parts passed to `applySpaceSlots` + `createSlotExtentCache`, proving:
    //    - name-only camera slot: 0 geometry mesh reads
    //    - 200 equal-rotation seat slots (100 pass, 100 fail): 1 geometry mesh read
    //    - 201 seat slots adding a 90 deg turn: 2 geometry mesh reads
    //    - negative control with unshared cache: 2 geometry mesh reads for 2 identical slots
    let geometryReads: number = 0;
    const watchCompiledGeometry = (
      compiled: ReturnType<typeof AutoMovieGeometryModel.assemblePart>["value"] & object,
    ) => ({
      ...compiled,
      scene: {
        ...compiled.scene,
        parts: compiled.scene.parts.map((part) => {
          const watchedGeom = { ...part.geometry };
          if (part.geometry.type === "mesh") {
            const origMesh = part.geometry.mesh;
            Object.defineProperty(watchedGeom, "mesh", {
              enumerable: true,
              get() {
                ++geometryReads;
                return origMesh;
              },
            });
          } else if (part.geometry.type === "primitive") {
            const origShape = part.geometry.shape;
            Object.defineProperty(watchedGeom, "shape", {
              enumerable: true,
              get() {
                ++geometryReads;
                return origShape;
              },
            });
          }
          return { ...part, geometry: watchedGeom };
        }),
      },
    });
    const compiledCamera = AutoMovieGeometryModel.assemblePart({ id: "camera", root: { part: cameraPart } });
    assert.ok(compiledCamera.success);
    const watchedCamera = watchCompiledGeometry(compiledCamera.value);
    const compiledSeat = AutoMovieGeometryModel.assemblePart({ id: "seat-65x40", root: { part: rectSeat } });
    assert.ok(compiledSeat.success);
    const watchedSeat = watchCompiledGeometry(compiledSeat.value);
    const makeResolved = (
      spaceId: string,
      places: IAutoMoviePartSpace["places"],
      partCompiled: typeof watchedSeat,
    ) => ({
      id: spaceId,
      occurrences: places.map((p) => {
        const f = p.frame as { readonly xyz: readonly [number, number, number]; readonly xyzw: readonly [number, number, number, number] };
        return {
          path: [p.name] as readonly [string, ...string[]],
          spacePath: [] as readonly string[],
          partFrame: f,
          worldFrame: {
            translation: { x: f.xyz[0], y: f.xyz[1], z: f.xyz[2] },
            rotation: { x: f.xyzw[0], y: f.xyzw[1], z: f.xyzw[2], w: f.xyzw[3] },
            scale: { x: 1, y: 1, z: 1 },
          },
          compiled: partCompiled,
          activeStatic: true,
          replaced: false,
          replaces: null,
        };
      }),
      openings: [],
      openingsByPath: {},
      layouts: [],
      staticParts: [],
      replacedPaths: [],
    });

    // Name-only slot: 0 geometry reads.
    geometryReads = 0;
    const camSlotApplied = applySpaceSlots(
      cameraSpace,
      makeResolved("studio", cameraSpace.places, watchedCamera),
      createSlotExtentCache(),
    );
    assert.equal(camSlotApplied.errors.length, 0);
    assert.equal(geometryReads, 0, "Name-only slot check must perform 0 geometry reads");

    // 200 equal-rotation uses: 100 failures, exactly 1 geometry read.
    geometryReads = 0;
    const applied200 = applySpaceSlots(
      row200,
      makeResolved("row-200", row200.places, watchedSeat),
      createSlotExtentCache(),
    );
    assert.equal(applied200.errors.length, 100);
    assert.equal(geometryReads, 1, "200 equal-rotation uses must perform exactly 1 geometry read");

    // 201 uses adding a 2nd turn: 100 failures, exactly 2 geometry reads.
    geometryReads = 0;
    const applied201 = applySpaceSlots(
      row201,
      makeResolved("row-201", row201.places, watchedSeat),
      createSlotExtentCache(),
    );
    assert.equal(applied201.errors.length, 100);
    assert.equal(geometryReads, 2, "Second turn must perform exactly 2 geometry reads");

    // Negative control: distinct fresh cache per call proves the getter fires on every uncached extent read.
    geometryReads = 0;
    const twoUnturned = row200.places.slice(0, 2);
    for (const single of twoUnturned) {
      applySpaceSlots(
        { type: "space", id: "uncached", places: [single] },
        makeResolved("uncached", [single], watchedSeat),
        createSlotExtentCache(),
      );
    }
    assert.equal(geometryReads, 2, "Negative control without shared cache must read geometry twice");
  });

  test("reports an unsupported placement course beside a replaced keyed copy and recovers on repair", () => {
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([cubeModel("cube", 0.1)]).success);
    const course = { shape: { type: "line", along: "z", align: "min", length: 2 }, count: 2 } as const;
    const scene = (invalid: boolean): IAutoMoviePartScene => ({
      space: {
        type: "space", id: "hall", places: [
          cube("pair", invalid ? { course } : {}),
          cube("side", { copies: [{ key: "a/b", frame: { ...CUBE_FRAME, xyz: [3, 0, 0] } }] }),
        ],
      },
      bodies: [{
        id: "box", fixed: true, rig: { type: "reference", target: "part-model", id: "cube" },
        replaces: { path: ["side", "a/b"], iterations: [] },
      }],
      body: "box", seconds: 1, bindings: [], attachments: [], statements: [],
      request: { ports: ["middle"], controls: [] },
    });
    for (const invalid of [false, true, true, false]) {
      const result = compiler.parts.scene(scene(invalid));
      try {
        assert.equal(result.success, !invalid);
        if (!result.success) {
          assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [
            ["unsupported", "$.space.places[0].use.course"],
          ]);
          assert.ok(result.motion);
        } else {
          const world = result.value.world("box", 0);
          assert.ok(world.success);
          assert.deepEqual(world.value.frame.xyz, [3, 0, 0]);
        }
      } finally {
        result.value?.close();
      }
    }
  });

  test("keeps the other slots beside a missing filling", () => {
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([cubeModel("cube", 0.2), cubeModel("actor", 0.1)]).success);
    const space: IAutoMoviePartSpace = {
      type: "space",
      id: "hall-missing",
      places: [
        {
          name: "left",
          frame: { xyz: [-2, 0, 0], xyzw: [0, 0, 0, 1] },
          use: cubeModel("inline-cube", 0.2).root,
        },
        {
          name: "missing",
          frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
          use: { part: { type: "reference", target: "part-model", id: "unregistered-chair" } },
        },
        {
          name: "right",
          frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] },
          use: { part: { type: "reference", target: "part-model", id: "cube" } },
        },
      ],
    };
    const played = compiler.parts.scene({
      space,
      bodies: [
        {
          id: "leftBody",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "cube" },
          replaces: { path: ["left"], iterations: [] },
        },
        {
          id: "rightBody",
          fixed: true,
          rig: { type: "reference", target: "part-model", id: "cube" },
          replaces: { path: ["right"], iterations: [] },
        },
      ],
      body: "leftBody",
      seconds: 1,
      bindings: [],
      attachments: [],
      statements: [],
      request: { ports: ["middle"], controls: [] },
    });
    assert.equal(played.success, false);
    assert.equal(played.value, null);
    assert.ok(played.motion !== undefined, "Failed scene with missing slot must retain drawable motion");
    assert.equal(played.errors.length, 1, JSON.stringify(played.errors));
    assert.equal(played.errors[0]!.kind, "reference");
    assert.equal(played.errors[0]!.value, "unregistered-chair");
  });

  test("stands one part inline and by reference at every source position", () => {
    const unitBlock = (width: number, height: number, depth: number, kg: number): IAutoMoviePart => ({
      type: "leaf",
      element: {
        shape: { type: "box", width, height, depth },
        weight: { type: "measured", kg },
        color: "#778899",
        roughness: 0.5,
      },
      ports: {
        base: { frame: { xyz: [0, -height / 2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: {
        top: { frame: { xyz: [0, height / 2, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      },
    });

    const stoolPart: IAutoMoviePart = unitBlock(0.4, 0.5, 0.4, 3);
    const altStoolPart: IAutoMoviePart = unitBlock(0.6, 0.5, 0.4, 5);
    const doorPart: IAutoMoviePart = unitBlock(0.9, 2.0, 0.08, 18);
    const finish = { color: "#999999", roughness: 0.5 } as const;
    const carPart: IAutoMoviePart = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 1.4, height: 2.2, depth: 1.4 },
        weight: { type: "measured", kg: 250 },
        color: "#778899",
        roughness: 0.5,
      },
      ports: {
        base: { frame: { xyz: [0, -1.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: {
        front: {
          frame: { xyz: [0, -1.1, 0], xyzw: [0, 0, 0, 1] },
          surface: {
            type: "patch",
            outline: [{ x: -0.7, z: -0.7 }, { x: 0.7, z: -0.7 }, { x: 0.7, z: 0.7 }, { x: -0.7, z: 0.7 }],
          },
          width: 1.4,
          depth: 1.4,
        },
      },
    };
    const panelPart: IAutoMoviePart = unitBlock(0.15, 0.25, 0.04, 1.2);
    const shrubPart: IAutoMoviePart = unitBlock(0.8, 1.2, 0.8, 12);

    const registered: readonly IAutoMoviePartModel[] = [
      { type: "part-model", id: "stool", root: { part: stoolPart } },
      { type: "part-model", id: "door", root: { part: doorPart } },
      { type: "part-model", id: "car", root: { part: carPart } },
      { type: "part-model", id: "panel", root: { part: panelPart } },
      { type: "part-model", id: "shrub", root: { part: shrubPart } },
    ];

    const src = (part: IAutoMoviePart, id: string, mode: "inline" | "ref"): IAutoMovieEnvironmentModelSource =>
      mode === "inline"
        ? { part }
        : { part: { type: "reference", target: "part-model", id } };

    const makeEnv = (mode: "inline" | "ref"): IAutoMovieEnvironmentDeclaration => ({
      type: "environment",
      id: "all-six-positions",
      seed: 42,
      entries: [
        // 1. Object position
        {
          id: "solo",
          type: "place",
          content: { type: "object", model: src(stoolPart, "stool", mode) },
        },
        // 2. Building opening fill position
        {
          id: "hall",
          type: "place",
          place: { offset: { x: 10, y: 0, z: 0 } },
          content: {
            type: "building",
            wallThickness: 0.2,
            slabThickness: 0.2,
            finish,
            levels: [{
              id: "ground",
              elevation: 0,
              height: 3,
              rooms: [{
                id: "room",
                outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 },
              }],
              openings: [{
                id: "entry",
                kind: "door",
                wall: { from: "room", to: null, edge: { from: { x: -3, z: 3 }, to: { x: 3, z: 3 } } },
                sill: 0,
                fill: { type: "model", model: src(doorPart, "door", mode) },
              }],
            }],
          },
        },
        // 3. Furnishing piece position (+ second distinct inline part under same furnishing to verify zero collision)
        {
          id: "lounge",
          type: "place",
          content: {
            type: "furnishing",
            room: { type: "room", room: ["hall", "ground", "room"] },
            pieces: [
              { id: "seatA", model: src(stoolPart, "stool", mode), relation: { type: "at", at: { x: -1, z: 0 } } },
              { id: "seatB", model: { part: altStoolPart }, relation: { type: "at", at: { x: 1, z: 0 } } },
            ],
          },
        },
        // 4 & 5. Carrier car + carrier stop fitting positions
        {
          id: "lift",
          type: "place",
          place: { offset: { x: -10, y: 0, z: 0 } },
          content: {
            type: "carrier",
            way: { direction: { x: 0, y: 1, z: 0 } },
            cars: [{ id: "cab", rest: 0, model: src(carPart, "car", mode) }],
            stops: [{
              id: "lobby",
              at: 0,
              site: "front",
              landing: { depth: 2, thickness: 0.2, finish },
              fittings: [{
                id: "call",
                model: src(panelPart, "panel", mode),
                y: 1.1,
              }],
            }],
          },
        },
        // 6. Terrain planted species position
        {
          id: "garden",
          type: "place",
          place: { offset: { x: 0, y: 0, z: 12 } },
          content: {
            type: "terrain",
            width: 8,
            depth: 8,
            relief: { type: "plane" },
            finish,
            tolerance: 0.05,
            plantings: [{
              id: "bed",
              area: { type: "rectangle", x: 1, z: 1, width: 6, depth: 6 },
              spacing: 1.5,
              species: [{ id: "boxwood", weight: 1, trunk: 0.2, model: src(shrubPart, "shrub", mode) }],
            }],
          },
        },
      ],
    });

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace(registered).success);

    const inlineEnv = compiler.environment.compile(makeEnv("inline"));
    const refEnv = compiler.environment.compile(makeEnv("ref"));
    assert.ok(inlineEnv.success, JSON.stringify(inlineEnv.success ? null : inlineEnv.errors));
    assert.ok(refEnv.success, JSON.stringify(refEnv.success ? null : refEnv.errors));

    const massOf = (pub: typeof inlineEnv.value.placements[number]["model"]): number | null => {
      if (pub === null) return null;
      const props = compiler.model.product(pub, { type: "properties" });
      assert.ok(props.success && props.value !== null);
      return props.value.mass;
    };

    // Equal placement paths, bounds and model masses across all 6 source positions.
    const summarize = (env: typeof inlineEnv.value) =>
      env.placements.map((p) => ({
        path: p.path,
        bounds: p.bounds,
        mass: massOf(p.model),
        parts: p.model?.model.parts.length ?? 0,
      }));
    const inlineSummary = summarize(inlineEnv.value);
    const refSummary = summarize(refEnv.value);
    assert.deepEqual(inlineSummary, refSummary);

    // Verify all 6 positions actually placed their parts with expected masses and distinct seatA vs seatB.
    const byPath = new Map(inlineSummary.map((row) => [row.path.join("/"), row]));
    assert.equal(byPath.get("solo")?.mass, 3);
    assert.equal(byPath.get("lounge/seatA")?.mass, 3);
    assert.equal(byPath.get("lounge/seatB")?.mass, 5);
    assert.equal(byPath.get("hall/ground/entry")?.mass, 18);
    assert.equal(byPath.get("lift/cab")?.mass, 250);
    assert.equal(byPath.get("lift/stops/lobby/call")?.mass, 1.2);

    // Verify terrain species instances match inline vs reference.
    const inlineInst = compiler.environment.instances(inlineEnv.value);
    const refInst = compiler.environment.instances(refEnv.value);
    assert.ok(inlineInst.success && refInst.success);
    assert.ok(inlineInst.value.length > 0 && inlineInst.value[0]!.transforms.length > 0);
    assert.equal(inlineInst.value[0]!.transforms.length, refInst.value[0]!.transforms.length);
    assert.equal(
      massOf(inlineInst.value[0]!.prototypes[0]!.model),
      massOf(refInst.value[0]!.prototypes[0]!.model),
    );
    assert.equal(massOf(inlineInst.value[0]!.prototypes[0]!.model), 12);

    // Faulty part produces equal findings inline vs reference.
    const badPart: IAutoMoviePart = {
      type: "leaf",
      element: { shape: { type: "box", width: -1, height: 0.5, depth: 0.5 }, weight: { type: "measured", kg: 2 } },
      ports: {},
    };
    assert.ok(compiler.parts.update({ type: "part-model", id: "stool", root: { part: badPart } }).success);
    const badInline = compiler.environment.compile({
      type: "environment",
      id: "bad-env",
      entries: [{ id: "bad", type: "place", content: { type: "object", model: { part: badPart } } }],
    });
    const badRef = compiler.environment.compile({
      type: "environment",
      id: "bad-env",
      entries: [{ id: "bad", type: "place", content: { type: "object", model: { part: { type: "reference", target: "part-model", id: "stool" } } } }],
    });
    assert.equal(badInline.success, false);
    assert.equal(badRef.success, false);
    assert.deepEqual(
      badInline.errors.map((e) => [e.kind, e.reason]),
      badRef.errors.map((e) => [e.kind, e.reason]),
    );
  });

  test("aligns a slotted part mount port in a part space and at every environment position", (): void => {
    // 0.2 m (X) x 2.0 m (Y) x 0.4 m (Z) slab whose origin sits at its centre (0, 0, 0)
    // and whose mount port `foot` sits 1.0 m below the origin at (0, -1, 0), turned +90 deg about +Y.
    // Mounting `foot` onto a slot frame shifts the slab up by +1.0 m (so min.y === 0, max.y === 2)
    // and rotates it -90 deg about +Y (so X span becomes 0.4 m and Z span becomes 0.2 m).
    const rotY90: readonly [number, number, number, number] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
    const finish = { color: "#aaaaaa" };
    const mountedDoorPart: IAutoMoviePart = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 2.0, depth: 0.4 },
        weight: { type: "measured", kg: 15 },
      },
      ports: {
        foot: { frame: { xyz: [0, -1, 0], xyzw: rotY90 }, accepts: "both" },
      },
      sites: {
        front: {
          frame: { xyz: [0, -1, 0], xyzw: [0, 0, 0, 1] },
          surface: {
            type: "patch",
            outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }],
          },
          width: 0.2,
          depth: 0.2,
        },
      },
    };
    const slot = {
      demand: {
        mount: "foot",
        maxSize: { x: 0.45, y: 2.05, z: 0.25 },
      },
    } as const;
    const tightSlot = {
      demand: {
        mount: "foot",
        maxSize: { x: 0.3, y: 2.05, z: 0.25 },
      },
    } as const;
    const src = (mode: "inline" | "ref", useSlot: typeof slot | typeof tightSlot = slot) =>
      mode === "inline"
        ? { part: mountedDoorPart, slot: useSlot }
        : { part: { type: "reference" as const, target: "part-model" as const, id: "mounted-door" }, slot: useSlot };

    const makeEnv = (mode: "inline" | "ref"): IAutoMovieEnvironmentDeclaration => ({
      type: "environment",
      id: `mounted-env-${mode}`,
      seed: 1,
      space: {
        type: "space",
        id: "mounted-space",
        places: [
          {
            name: "inSpace",
            frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            use: src(mode),
          },
        ],
      },
      entries: [
        {
          id: "solo",
          type: "place",
          place: { offset: { x: 4, y: 0, z: 0 } },
          content: { type: "object", model: src(mode) },
        },
        {
          id: "hall",
          type: "place",
          place: { offset: { x: 10, y: 0, z: 0 } },
          content: {
            type: "building",
            wallThickness: 0.2,
            slabThickness: 0.2,
            finish,
            levels: [{
              id: "ground",
              elevation: 0,
              height: 3,
              rooms: [{
                id: "room",
                outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 },
              }],
              openings: [{
                id: "entry",
                kind: "door",
                wall: { from: "room", to: null, edge: { from: { x: -3, z: 3 }, to: { x: 3, z: 3 } } },
                sill: 0,
                fill: { type: "model", model: src(mode) },
              }],
            }],
          },
        },
        {
          id: "lounge",
          type: "place",
          content: {
            type: "furnishing",
            room: { type: "room", room: ["hall", "ground", "room"] },
            pieces: [
              { id: "pieceA", model: src(mode), relation: { type: "at", at: { x: -1, z: 0 } } },
            ],
          },
        },
        {
          id: "lift",
          type: "place",
          place: { offset: { x: -10, y: 0, z: 0 } },
          content: {
            type: "carrier",
            way: { direction: { x: 0, y: 1, z: 0 } },
            cars: [{ id: "cab", rest: 0, model: src(mode) }],
            stops: [{
              id: "lobby",
              at: 0,
              site: "front",
              landing: { depth: 2, thickness: 0.2, finish },
              fittings: [{
                id: "call",
                model: src(mode),
                y: 0,
              }],
            }],
          },
        },
        {
          id: "garden",
          type: "place",
          place: { offset: { x: 0, y: 0, z: 12 } },
          content: {
            type: "terrain",
            width: 8,
            depth: 8,
            relief: { type: "plane" },
            finish,
            tolerance: 0.05,
            plantings: [{
              id: "bed",
              area: { type: "rectangle", x: 1, z: 1, width: 6, depth: 6 },
              spacing: 1.5,
              species: [{ id: "marker", weight: 1, trunk: 0.2, model: src(mode) }],
            }],
          },
        },
      ],
    });

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([{ type: "part-model", id: "mounted-door", root: { part: mountedDoorPart } }]).success);

    const inlineEnv = compiler.environment.compile(makeEnv("inline"));
    const refEnv = compiler.environment.compile(makeEnv("ref"));
    assert.ok(inlineEnv.success, JSON.stringify(inlineEnv.success ? null : inlineEnv.errors));
    assert.ok(refEnv.success, JSON.stringify(refEnv.success ? null : refEnv.errors));

    const boundsByPath = (env: typeof inlineEnv.value) =>
      new Map(env.placements.map((p) => [p.path.join("/"), p.bounds]));
    const inlineBounds = boundsByPath(inlineEnv.value);
    const refBounds = boundsByPath(refEnv.value);

    // Every position must stand with its mount port at y = 0 (min.y === 0, max.y === 2.0)
    // and turned extent (0.4 m along slot X, 0.2 m along slot Z), matching inline vs ref and part space.
    for (const key of ["inSpace", "solo", "lounge/pieceA", "hall/ground/entry", "lift/cab", "lift/stops/lobby/call"]) {
      const bIn = inlineBounds.get(key);
      const bRef = refBounds.get(key);
      assert.ok(bIn && bRef, `Missing bounds for ${key}`);
      assert.ok(Math.abs(bIn.min.y - 0) < 1e-6, `${key} inline min.y=${bIn.min.y} expected 0`);
      assert.ok(Math.abs(bIn.max.y - 2) < 1e-6, `${key} inline max.y=${bIn.max.y} expected 2`);
      assert.ok(Math.abs(bRef.min.y - 0) < 1e-6, `${key} ref min.y=${bRef.min.y} expected 0`);
      assert.ok(Math.abs(bRef.max.y - 2) < 1e-6, `${key} ref max.y=${bRef.max.y} expected 2`);
      if (key !== "lift/stops/lobby/call") {
        assert.ok(Math.abs((bIn.max.x - bIn.min.x) - 0.4) < 1e-6, `${key} X span=${bIn.max.x - bIn.min.x} expected 0.4`);
        assert.ok(Math.abs((bIn.max.z - bIn.min.z) - 0.2) < 1e-6, `${key} Z span=${bIn.max.z - bIn.min.z} expected 0.2`);
      }
    }

    // Public environment anchor on the mounted part's `front` site (coincident with `foot`) must land on solo's origin (4, 0, 0).
    const soloAnchor = compiler.environment.anchor({ environment: inlineEnv.value, path: ["solo", "front"] });
    assert.ok(soloAnchor.success, JSON.stringify(soloAnchor.success ? null : soloAnchor.errors));
    assert.ok(Math.abs(soloAnchor.value.frame.position.x - 4) < 1e-6);
    assert.ok(Math.abs(soloAnchor.value.frame.position.y - 0) < 1e-6);
    assert.ok(Math.abs(soloAnchor.value.frame.position.z - 0) < 1e-6);

    // Terrain planted species prototype restExtent must also be mounted at min.y = 0, max.y = 2, X = 0.4, Z = 0.2.
    const inlineInst = compiler.environment.instances(inlineEnv.value);
    assert.ok(inlineInst.success && inlineInst.value.length > 0);
    const protoExtent = compiler.model.product(inlineInst.value[0]!.prototypes[0]!.model, { type: "restExtent" });
    assert.ok(protoExtent.success);
    assert.ok(Math.abs(protoExtent.value.min.y - 0) < 1e-6);
    assert.ok(Math.abs(protoExtent.value.max.y - 2) < 1e-6);
    assert.ok(Math.abs((protoExtent.value.max.x - protoExtent.value.min.x) - 0.4) < 1e-6);
    assert.ok(Math.abs((protoExtent.value.max.z - protoExtent.value.min.z) - 0.2) < 1e-6);

    // Tight maxSize.x = 0.3 m must fail on the 90 deg turned filling whose mounted X span is 0.4 m.
    const tooWide = compiler.environment.compile({
      type: "environment",
      id: "too-wide-env",
      entries: [{ id: "solo", type: "place", content: { type: "object", model: src("inline", tightSlot) } }],
    });
    assert.equal(tooWide.success, false);
    assert.ok(tooWide.errors.some((e) => e.reason.includes("0.4") && e.reason.includes("0.3")));
    assert.ok(
      tooWide.errors.some((e) =>
        e.path === "$.entries.solo.content.model.slot.demand.maxSize.x",
      ),
      JSON.stringify(tooWide.errors.map((e) => e.path)),
    );

    // Authored rectangular site meets demanded compiled surface "patch", and slot.names.sites remaps
    // scene/model affordances so a furnishing piece placed `{ type: "on", piece, site: "top" }` stands on it.
    const deskPart: IAutoMoviePart = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 1.2, height: 0.8, depth: 0.6 },
        weight: { type: "measured", kg: 20 },
      },
      ports: {
        foot: { frame: { xyz: [0, -0.4, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      sites: {
        plate: {
          frame: { xyz: [0, 0.4, 0], xyzw: [0, 0, 0, 1] },
          surface: { type: "rectangle", width: 1.2, depth: 0.6 },
        },
      },
    };
    const lampPart: IAutoMoviePart = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 0.4, depth: 0.2 },
        weight: { type: "measured", kg: 2 },
      },
      ports: {
        base: { frame: { xyz: [0, -0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const mappedFurnishing = compiler.environment.compile({
      type: "environment",
      id: "mapped-furnishing",
      entries: [
        {
          id: "hall",
          type: "place",
          content: {
            type: "building",
            wallThickness: 0.2,
            slabThickness: 0.2,
            finish,
            levels: [{
              id: "ground",
              elevation: 0,
              height: 3,
              rooms: [{ id: "room", outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 } }],
            }],
          },
        },
        {
          id: "suite",
          type: "place",
          content: {
            type: "furnishing",
            room: { type: "room", room: ["hall", "ground", "room"] },
            pieces: [
              {
                id: "desk",
                model: {
                  part: deskPart,
                  slot: {
                    demand: { mount: "foot", sites: { top: { surface: "patch" } } },
                    names: { sites: { top: "plate" } },
                  },
                },
                relation: { type: "at", at: { x: 0, z: 0 } },
              },
              {
                id: "lamp",
                model: {
                  part: lampPart,
                  slot: { demand: { mount: "base" } },
                },
                relation: { type: "on", piece: "desk", site: "top" },
              },
            ],
          },
        },
      ],
    });
    assert.ok(
      mappedFurnishing.success,
      JSON.stringify(mappedFurnishing.success ? null : mappedFurnishing.errors),
    );
    const lampBounds = mappedFurnishing.value.placements.find(
      (p) => p.path.join("/") === "suite/lamp",
    )?.bounds;
    assert.ok(lampBounds !== undefined && lampBounds !== null);
    assert.ok(Math.abs(lampBounds.min.y - 0.8) < 1e-6, `Expected lamp min.y=0.8, got ${lampBounds.min.y}`);
    assert.ok(Math.abs(lampBounds.max.y - 1.2) < 1e-6, `Expected lamp max.y=1.2, got ${lampBounds.max.y}`);
  });

  test("measures projected turns of placements and copies in the receiving room", () => {
    using compiler = new AutoMovieCompiler();
    const rail: IAutoMoviePart = {
      type: "leaf",
      ports: {},
      element: {
        shape: { type: "box", width: 0.04, height: 0.1, depth: 0.432 },
        weight: { type: "measured", kg: 1 },
      },
    };
    const build = (projected: boolean, axis: "x" | "z") => {
      const turn = (sense: "positive" | "negative") => projected
        ? { axis: "y", length: 1, projection: 0, sense } as const
        : { axis: "y", degrees: sense === "positive" ? 90 : -90 } as const;
      const frame = { type: "turns", xyz: [0, 0.32, 1], turns: [turn("negative")] } as const;
      const slot = { demand: { maxSize: { [axis]: 0.08 } } };
      return compiler.environment.compile({
        type: "environment",
        id: "hall",
        entries: [],
        space: {
          type: "space",
          id: "hall",
          places: [],
          children: [{
            name: "room",
            frame: { type: "turns", xyz: [2, 0, 3], turns: [turn("positive")] },
            space: {
              type: "space",
              id: "room",
              places: [
                { name: "rail", frame, use: { part: rail, slot } },
                {
                  name: "row",
                  frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] },
                  use: { part: rail, slot, copies: [{ key: "end", frame }] },
                },
              ],
            },
          }],
        },
      });
    };
    // The turns cancel in world space. The rails run along room X and world Z.
    const results = [false, true].map((projected) => ({
      fits: build(projected, "z"),
      exceeds: build(projected, "x"),
    }));
    for (const { fits, exceeds } of results) {
      assert.ok(fits.success, JSON.stringify(fits.success || fits.errors));
      assert.equal(fits.value.placements.length, 2);
      for (const { bounds } of fits.value.placements) {
        assert.ok(bounds);
        assert.ok(Math.abs(bounds.max.x - bounds.min.x - 0.04) < 1e-9);
        assert.ok(Math.abs(bounds.max.z - bounds.min.z - 0.432) < 1e-9);
      }
      assert.equal(exceeds.success, false);
      assert.deepEqual(exceeds.errors.map((error) => error.path), [
        "$.space.children[0].space.places[0].use.slot.demand.maxSize.x",
        "$.space.children[0].space.places[1].use.copies[0].slot.demand.maxSize.x",
      ]);
    }
  });

  test("measures slot maxSize in receiving space coordinates and shifts colon-named static parts", () => {
    const seatPart: IAutoMoviePart = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.65, height: 0.8, depth: 0.4 },
        weight: { type: "measured", kg: 8 },
      },
      ports: {
        foot: { frame: { xyz: [0, -0.4, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const q90Y: readonly [number, number, number, number] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
    const widthLimit = { demand: { mount: "foot", maxSize: { x: 0.6 } } } as const;
    const sceneFor = (space: IAutoMoviePartSpace): IAutoMoviePartScene => ({
      space,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: [{
        id: "actor",
        fixed: true,
        rig: { type: "reference", target: "part-model", id: "actor" },
        start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
      body: "actor",
      seconds: 1,
      bindings: [],
      attachments: [],
      statements: [],
      request: { ports: [], controls: [] },
    });

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([cubeModel("actor", 0.1)]).success);

    // 1. Unturned 0.65 x 0.40 seat inside a child room rotated 90 deg in its parent must still
    //    fail its local 0.60 m X demand in the receiving space (not read 0.40 from worldFrame).
    const rotatedRoomSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "parent-hall",
      places: [],
      children: [{
        name: "room",
        frame: { xyz: [0, 0, 0], xyzw: q90Y },
        space: {
          type: "space",
          id: "child-room",
          places: [{
            name: "seat",
            frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            use: { part: seatPart, slot: widthLimit },
          }],
        },
      }],
    };
    const failedRotated = compiler.parts.scene(sceneFor(rotatedRoomSpace));
    assert.equal(failedRotated.success, false);
    assert.ok(
      failedRotated.errors.some((e) =>
        e.path.endsWith("children[0].space.places[0].use.slot.demand.maxSize.x") ||
        e.path.includes("maxSize.x"),
      ),
      JSON.stringify(failedRotated.errors),
    );

    // 2. Control: turning the seat 90 deg locally inside the same rotated room satisfies local 0.60 X.
    const turnedSeatSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "parent-hall-turned",
      places: [],
      children: [{
        name: "room",
        frame: { xyz: [0, 0, 0], xyzw: q90Y },
        space: {
          type: "space",
          id: "child-room-turned",
          places: [{
            name: "seat",
            frame: { xyz: [0, 0, 0], xyzw: q90Y },
            use: { part: seatPart, slot: widthLimit },
          }],
        },
      }],
    };
    const passedTurned = compiler.parts.scene(sceneFor(turnedSeatSpace));
    assert.ok(passedTurned.success, JSON.stringify(passedTurned.success ? null : passedTurned.errors));
    passedTurned.value.close();

    // 3. Colon-bearing placement name `desk:left` shifts its static part transform identically
    //    to the mounted occurrence (y = +0.4 so its foot at local y = -0.4 stands at world y = 0).
    const colonSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "colon-space",
      places: [{
        name: "desk:left",
        frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] },
        use: { part: seatPart, slot: { demand: { mount: "foot" } } },
      }],
    };
    const raw = AutoMovieGeometryModel.resolvePartSpace({ space: colonSpace });
    assert.ok(raw.success, JSON.stringify(raw.success ? null : raw.errors));
    const applied = applySpaceSlots(colonSpace, raw.value, createSlotExtentCache());
    assert.equal(applied.errors.length, 0, JSON.stringify(applied.errors));
    const occ = applied.compiled.occurrences.find((o) => o.path.join("/") === "desk:left");
    assert.ok(occ !== undefined);
    assert.ok(Math.abs(occ.worldFrame.translation.x - 2) < 1e-6);
    assert.ok(Math.abs(occ.worldFrame.translation.y - 0.4) < 1e-6);
    const staticPart = applied.compiled.staticParts.find((p) =>
      p.id.startsWith(`${JSON.stringify(["desk:left"])}:`),
    );
    assert.ok(staticPart !== undefined, JSON.stringify(applied.compiled.staticParts.map((p) => p.id)));
    assert.ok(staticPart.transform !== undefined && staticPart.transform !== null);
    assert.ok(
      Math.abs(staticPart.transform.translation.x - occ.worldFrame.translation.x) < 1e-6 &&
        Math.abs(staticPart.transform.translation.y - occ.worldFrame.translation.y) < 1e-6 &&
        Math.abs(staticPart.transform.translation.z - occ.worldFrame.translation.z) < 1e-6,
      `Static part transform ${JSON.stringify(staticPart.transform.translation)} must match mounted occurrence ${JSON.stringify(occ.worldFrame.translation)}`,
    );
    const colonScene = compiler.parts.scene(sceneFor(colonSpace));
    assert.ok(colonScene.success, JSON.stringify(colonScene.success ? null : colonScene.errors));
    colonScene.value.close();
  });

  test("binds, mounts and collects limits across keyed repeated child spaces (#8810)", () => {
    const seatPart: IAutoMoviePart = {
      type: "leaf",
      element: { shape: { type: "box", width: 0.5, height: 0.8, depth: 0.4 }, weight: { type: "measured", kg: 5 } },
      ports: { foot: { frame: { xyz: [0, -0.4, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
      sites: { top: { frame: { xyz: [0, 0.4, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    };
    const wideSeatPart: IAutoMoviePart = {
      type: "leaf",
      element: { shape: { type: "box", width: 0.9, height: 0.8, depth: 0.4 }, weight: { type: "measured", kg: 8 } },
      ports: { foot: { frame: { xyz: [0, -0.4, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
      sites: { top: { frame: { xyz: [0, 0.4, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    };
    const benchBay: IAutoMoviePartSpace = {
      type: "space",
      id: "bench-bay",
      places: [{
        name: "seat",
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        use: {
          part: { type: "reference", target: "part-model", id: "seat" },
          slot: { demand: { mount: "foot", maxSize: { x: 0.6 } } },
        },
      }],
      controlLimits: [{
        id: "bay-limit",
        maxActive: 1,
        members: [{ thing: ["seat"], control: "tilt", active: [5, 90] }],
      }],
    };
    const wideBay: IAutoMoviePartSpace = {
      ...benchBay,
      id: "wide-bay",
      places: [{
        name: "seat",
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        use: {
          part: { type: "reference", target: "part-model", id: "wide-seat" },
          slot: { demand: { mount: "foot", maxSize: { x: 0.6 } } },
        },
      }],
    };
    const keys = Array.from({ length: 16 }, (_, i) => `k${i}`);
    const hallSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "gym-hall",
      places: [],
      children: [{
        name: "benches",
        space: benchBay,
        repeat: {
          keys,
          relation: { type: "grid", columns: 4, stepX: 2, stepZ: 2 },
          byKey: { k5: { space: wideBay } },
        },
      }],
    };

    // 1. `bindPartSpace` registers every member path `["benches", key, "seat"]` while sharing
    //    the single bound space definition across all 15 uncustomized members.
    const seatUse: IAutoMoviePartUse = { part: seatPart };
    const wideUse: IAutoMoviePartUse = { part: wideSeatPart };
    const bound = bindPartSpace(hallSpace, {
      resolve: (id) => (id === "seat" ? seatUse : id === "wide-seat" ? wideUse : null),
      outline: () => ({ cyclic: false, draws: false }),
    });
    assert.equal(bound.errors.length, 0, JSON.stringify(bound.errors));
    for (const k of keys) {
      const ref = bound.referenceAt([JSON.stringify(["benches", k, "seat"])]);
      assert.ok(ref !== undefined, `missing bound reference for benches/${k}/seat`);
      assert.deepEqual(
        ref.at,
        k === "k5"
          ? ["children", 0, "repeat", "byKey", "k5", "space", "places", 0, "use", "part"]
          : ["children", 0, "space", "places", 0, "use", "part"],
      );
    }

    // 2. `collectSpaceControlLimits` scopes each member's control limit under `["benches", key, ...]`.
    const limits = collectSpaceControlLimits(hallSpace);
    assert.equal(limits.length, 16);
    assert.deepEqual(limits[0]!.limit.members[0]!.thing, ["benches", "k0", "seat"]);
    assert.deepEqual(limits[5]!.limit.members[0]!.thing, ["benches", "k5", "seat"]);

    // 3. Real `AutoMovieCompiler` session compiles all 16 bays, reports ONLY `k5`'s slot maxSize
    //    breach while mounting the other 15 bays at y = +0.4 (foot at y = 0), and assembles `seat` once!
    const executed: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    assert.ok(
      compiler.parts.replace([
        { type: "part-model", id: "seat", root: { part: seatPart } },
        { type: "part-model", id: "wide-seat", root: { part: wideSeatPart } },
        cubeModel("actor", 0.1),
      ]).success,
    );
    const compiled = compiler.environment.compile({
      type: "environment",
      id: "gym",
      entries: [],
      space: hallSpace,
    });
    assert.equal(compiled.success, false);
    assert.equal(compiled.errors.length, 1, JSON.stringify(compiled.errors));
    assert.ok(compiled.errors[0]!.reason.includes("0.9") && compiled.errors[0]!.reason.includes("0.6"));
    assert.ok(compiled.value !== null);
    assert.equal(compiled.value.placements.length, 16);
    const k0 = compiled.value.placements.find((p) => p.path.join("/") === "benches/k0/seat");
    const k15 = compiled.value.placements.find((p) => p.path.join("/") === "benches/k15/seat");
    assert.ok(k0 && k15);
    assert.ok(Math.abs(k0.frame.position.y - 0.4) < 1e-6);
    assert.ok(Math.abs(k15.frame.position.y - 0.4) < 1e-6);
    assert.equal(
      executed.filter((n) => n === "partModel.compile").length,
      2,
      "Only 2 distinct part definitions (`seat` + `wide-seat`) may compile across 16 repeated bays",
    );
    assert.equal(
      executed.filter((n) => n === "partModel.space").length,
      1,
      "16 repeated bays in one space must resolve the space once",
    );
  });
});
