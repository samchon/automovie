import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

const port = (x: number, y: number, z: number): IAutoMoviePartPort => ({
  frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  accepts: "both",
});

const block = (
  ports: Readonly<Record<string, IAutoMoviePartPort>>,
): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
  },
  ports,
});

/** Two leaves that turn on one post, with what is stated for their rig. */
const doors = (
  rig: IAutoMovieModelRig,
  drive: "independent" | "follower" = "independent",
): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "post",
  uses: {
    post: { part: block({ west: port(-0.1, 0, 0), east: port(0.1, 0, 0) }) },
    left: { part: block({ pin: port(0.1, 0, 0) }) },
    right: { part: block({ pin: port(-0.1, 0, 0) }) },
  },
  joins: {
    left: {
      type: "hinge",
      from: { use: "post", name: "west" },
      to: { use: "left", name: "pin" },
      range: [-90, 90],
    },
    right: {
      type: "hinge",
      from: { use: "post", name: "east" },
      to: { use: "right", name: "pin" },
      range: [-90, 90],
      drive,
    },
  },
  controls: { left: { joint: "left" }, right: { joint: "right" } },
  rig,
});

const zero = { least: 0, most: 0 } as const;

/** One entry of every form that an assembly may state for its rig. */
const everything: IAutoMovieModelRig = {
  channels: [{ id: "key", unit: "share", range: { least: 0, most: 1 }, rest: 0, speed: 2, tolerance: 0.01 }],
  shares: [{ id: "both", parts: [{ coordinate: { of: "left" } }, { coordinate: { of: "right" } }] }],
  carriers: [{ link: "left", ends: [] }],
  symmetries: [{
    id: "mirror",
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts: [{ from: "left", to: "right" }, { from: "right", to: "left" }],
    values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }],
  }],
  loose: [{ type: "joints", id: "leaves", joints: ["left", "right"] }],
  relations: [{ type: "covered", id: "shut", of: "left", on: "right", tolerance: 0.001 }],
  materials: [{ id: "brass", friction: 0.4 }],
  sounds: [{ id: "creak", values: [] }],
  coordinates: [{ coordinate: { of: "left" }, stiffness: 3, damping: 1 }],
  couplings: [
    // A catch that holds the leaf shut until the key turns.
    {
      type: "sum", id: "catch", terms: [{ coordinate: { of: "left" }, factor: 1 }], range: zero,
      while: [{ coordinate: { of: "left" }, range: zero }, { coordinate: { of: "key" }, range: zero }],
    },
    { type: "sum", id: "lock", terms: [{ coordinate: { of: "left" }, factor: 1 }], range: zero, at: "engaged" },
    { type: "sum", id: "play", terms: [{ coordinate: { of: "left" }, factor: 1 }, { coordinate: { of: "right" }, factor: -1 }], range: { least: 0, most: 5 } },
    { type: "table", id: "ratchet", leader: { of: "key" }, follower: { of: "left" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }], oneWay: { toward: "greater" } },
    { type: "table", id: "belt", leader: { of: "key" }, follower: { of: "left" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }], repeats: true },
    { type: "table", id: "axis", leader: { of: "key" }, follower: { of: "left", axis: "y" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }] },
    { type: "rod", id: "rod", leader: { of: "left" }, follower: { of: "right" }, crank: 0.1, rod: 0.3 },
    { type: "stroke", id: "stroke", leader: { of: "left" }, follower: { of: "right" }, travel: 10 },
    { type: "formula", id: "formula", leader: { of: "left" }, follower: { of: "right" }, value: "leader" },
    { type: "linkage", id: "linkage", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, against: { part: "right" } },
    { type: "line", id: "line", leader: { of: "left" }, follower: { of: "right" }, line: "rope" },
    { type: "passing", id: "passing", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, plane: { part: null }, over: 0.1 },
    { type: "pickup", id: "pickup", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, against: { part: "right" } },
  ],
  sites: [{ id: "knob", at: { part: "left" } }],
  ends: [{ id: "hand", from: "left", site: "knob" }],
};

test("publishes every entry of a stated rig or tells it where it stands", (): void => {
  const missing: string[] = [];
  let entries: number = 0;
  for (const nested of [false, true]) {
    const own: IAutoMoviePartAssembly = doors(everything);
    const made = AutoMovieGeometryModel.assemblePart({
      id: "doors",
      root: { part: nested ? { type: "assembly", base: "inner", uses: { inner: { part: own } }, joins: {} } : own },
    });
    assert.ok(made.value !== null);
    const stated: Readonly<Record<string, unknown>> = { ...made.value.statedRig };
    const findings = [...(made.success ? [] : made.errors), ...(made.warnings ?? [])];
    for (const [member, rows] of Object.entries(everything))
      for (const [index, row] of (rows as readonly object[]).entries()) {
        entries += 1;
        const at: string = JSON.stringify(["rig", member, index]).slice(1, -1);
        const told: boolean = findings.some(({ segments }) => `${JSON.stringify(segments).slice(0, -1)},`.includes(`,${at},`));
        // A nested name is its own one behind the name of its use.
        const names: readonly string[] = [(row as { readonly id?: string }).id ?? "left"].flatMap((id) => [`"${id}"`, `:${id}"`]);
        const kept: boolean = JSON.stringify(stated[member] ?? []).match(/"(?:id|of|link)":"[^"]*"/g)
          ?.some((name) => names.some((end) => name.endsWith(end))) ?? false;
        if (!told && !kept) missing.push(`${nested ? "nested " : ""}${member}.${index}`);
      }
  }
  assert.equal(entries, 2 * 24);
  assert.deepEqual(missing, []);
});

test("keeps the speed and the tolerance of a channel", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: doors({ channels: everything.channels! }) } });
  assert.ok(made.success);
  assert.deepEqual(made.value.statedRig?.channels, everything.channels);
});

test("tells an output that it cannot follow and keeps those of a compiled part", (): void => {
  const lit: IAutoMoviePartAssembly = {
    ...doors({ channels: everything.channels! }),
    outputs: [{ channel: "key", factor: 1, to: { type: "morph", target: "bend" } }],
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "lit", root: { part: lit } });
  assert.ok(inner.success);
  const outer = AutoMovieGeometryModel.assemblePart({
    id: "outer",
    root: { part: { type: "assembly", base: "lamp", uses: { lamp: { part: { type: "reference", target: "part-model", id: "lit" } } }, joins: {} } },
    resolveCompiled: () => inner.value,
  });
  assert.ok(outer.success);
  assert.deepEqual(outer.value.scene.outputs, [{ channel: "lamp:key", factor: 1, to: { type: "morph", target: "bend" } }]);

  const lost = AutoMovieGeometryModel.assemblePart({
    id: "lost",
    root: { part: { ...lit, outputs: [
      { channel: "absent", factor: 1, to: { type: "morph", target: "bend" } },
      { channel: "key", factor: 1, to: { type: "fill", part: "post", depth: 0.1 } },
    ] } },
  });
  assert.ok(!lost.success);
  assert.deepEqual(
    lost.errors.map(({ kind, segments }) => [kind, segments]),
    [["reference", ["root", "outputs", 0, "channel"]], ["unsupported", ["root", "outputs", 1, "to"]]],
  );
});

test("takes the bound use of a copy where one is supplied", (): void => {
  const sized = (width: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: { shape: { type: "box", width, height: 0.1, depth: 0.1 }, weight: { type: "density", kgPerM3: 1000 } },
    ports: {},
  });
  const asked: string[] = [];
  const made = AutoMovieGeometryModel.assemblePart({
    id: "shelf",
    root: { part: {
      type: "assembly",
      base: "board",
      uses: {
        board: { part: sized(1) },
        books: { part: sized(0.1), copies: ["a", "b"].map((key) => ({ key, frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] } })) },
      },
      joins: {},
    } },
    resolveCopy: (path) => {
      asked.push(path.join("/"));
      return path.at(-1) === "books[b]" ? { part: sized(0.3) } : null;
    },
  });
  assert.ok(made.success);
  assert.deepEqual(asked, ["shelf/books[a]", "shelf/books[b]"]);
  // 1000 kg/m^3 over 0.1 by 0.1 metres is 10 kg for each metre of width.
  const masses: readonly number[] = [...Object.values(made.value.masses)].sort((a, b) => a - b);
  for (const [index, expected] of [1, 3, 10].entries()) assert.ok(nclose(masses[index]!, expected, 1e-12));
});

test("tells an unnamed site of a frame",(): void => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "bare",
    root: { part: {
      type: "frame",
      ports: { base: port(0, 0, 0) },
      sites: { "": { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    } },
  });
  assert.ok(!made.success);
  assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["root", "sites"]]]);
});

test("tells a drawing without any part and compiles and poses the same model", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "bones",
    root: { part: {
      type: "assembly",
      base: "hip",
      uses: { hip: { part: { type: "frame", ports: { knee: port(0, 0, 0) } } }, shin: { part: { type: "frame", ports: { top: port(0, 0, 0), foot: port(1, 0, 0) } } } },
      joins: { knee: { type: "hinge", from: { use: "hip", name: "knee" }, to: { use: "shin", name: "top" }, range: [0, 90] } },
      ports: { foot: { use: "shin", name: "foot" } },
      controls: { knee: { joint: "knee" } },
    } },
  });
  assert.ok(made.success);
  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: ["foot"], controls: ["knee"] });
  assert.ok(reader.success && reader.value.pose({ knee: 90 }).success);
  const drawn = AutoMovieGeometryModel.realizePartAppearance(made.value);
  assert.ok(!drawn.success && drawn.value !== null);
  assert.deepEqual(drawn.errors.map(({ producer, kind, segments }) => [producer, kind, segments]), [["model.drawing", "missing", ["root"]]]);
  assert.deepEqual(drawn.value.parts, []);

  const solid = AutoMovieGeometryModel.assemblePart({ id: "post", root: { part: block({}) } });
  assert.ok(solid.success && AutoMovieGeometryModel.realizePartAppearance(solid.value).success);
});
