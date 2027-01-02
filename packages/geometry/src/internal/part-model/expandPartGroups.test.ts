import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeExtrusion,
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

const leaf = (ports: IAutoMoviePartLeaf["ports"]): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports,
});

const outer = [{ x: 0, y: 0 }, { x: 9, y: 0 }];
const shape: IAutoMovieModelShapeExtrusion = { type: "extrusion", depth: 1, outer };
const plate: IAutoMoviePartLeaf = {
  ...leaf({}),
  element: { ...leaf({}).element, shape },
  form: { control: "press", rows: [{ at: 0 }, { at: 1, shape: { ...shape, depth: 0.5 } }] },
};
const fin: IAutoMoviePartLeaf = leaf({ pin: port(0, 0, 0) });
const mirror = {
  id: "sides", map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } }, parts: [], values: [],
} as const;
const drawing = {
  type: "loft", name: "hull", axis: { type: "level", origin: null },
  loops: [{ name: "outer", sections: [{ station: 0, outline: [{ point: [0, 0], corner: true }] }] }],
} as const;
const patch = { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "rectangle", width: 0.04, depth: 0.04 } } as const;
const turn = { form: "linear", part: "root", by: "press" } as const;
const index = { dimension: "{i}" } as const;

test("each kind of contribution gives the declaration that writes its members out", (): void => {
  /** What stands in the assembly before its groups are added. */
  const base = {
    type: "assembly", base: "root",
    joins: {},
    covers: { skin: { parts: ["root"] } },
    webs: { net: { lines: [[{ at: { use: "root", name: "seat1" } }]] } },
  } as const;
  const grouped = (count: number): IAutoMoviePartAssembly => ({
    ...base,
    uses: { root: { part: leaf({}) }, plate: { part: plate } },
    rig: { symmetries: [mirror] },
    groups: [{
      index: "i", first: 1, count: { name: "fins", value: count, least: 1, reason: "Whole fins." },
      each: {
        uses: { "fin{i}": { part: fin } },
        joins: { "fin{i}": {
          type: "hinge", from: { use: "root", name: "seat{i}" }, to: { use: "fin{i}", name: "pin" }, range: [-30, 30],
        } },
        ports: { "tip{i}": { use: "fin{i}", name: "pin" } },
        sites: { "pad{i}": { use: "root", name: "pad{i}" } },
        controls: { "swing{i}": { joint: "fin{i}" } },
        lines: { "stay{i}": {
          from: { at: { use: "root", name: "seat{i}" } }, to: { at: { use: "fin{i}", name: "pin" } }, radius: 0.01,
        } },
        outputs: [{ channel: "glow{i}", factor: index, to: { type: "fill", part: "fin{i}", share: 0.5 } }],
        copies: { plate: [{ key: "copy{i}" }] },
        coverParts: { skin: ["fin{i}"] },
        webLines: { net: [[{ at: { use: "fin{i}", name: "pin" } }]] },
        childPorts: { root: { "seat{i}": { frame: { xyz: [index, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } } },
        childSites: { root: { "pad{i}": patch } },
        childOutlines: { plate: [{ x: index, y: 1 }] },
        childHoles: { plate: [[{ x: index, y: 0.2 }, { x: index, y: 0.4 }, { x: 0, y: 0.3 }]] },
        childLoftOutlines: { root: [{ point: [index, 1], mark: "rib{i}" }] },
        childFormPorts: { plate: { 1: { "peg{i}": [index, 1, 0] } } },
        rig: { couplings: [{
          type: "line", id: "pull{i}", line: "stay{i}", leader: { of: "press" }, follower: { of: "fin{i}" },
        }] },
        symmetries: { sides: { parts: [{ from: "fin{i}", to: "fin{i.reverse}" }] } },
      },
      atFirst: { totalKg: 5, childDrawings: { root: drawing } },
      atLast: { bends: [turn], webs: { edge: { lines: [] } }, covers: { rim: { parts: ["fin{i}"] } } },
    }],
  });
  const written = (count: number): IAutoMoviePartAssembly => {
    const at: readonly number[] = Array.from({ length: count }, (_, i) => i + 1);
    const each = <T>(make: (i: number) => [string, T]): Record<string, T> => Object.fromEntries(at.map(make));
    const root = leaf(each((i) => ["seat" + i, port(i, 0, 0)]));
    return {
      ...base,
      uses: {
        root: { part: {
          ...root,
          sites: each((i) => ["pad" + i, patch]),
          drawing: { ...drawing, loops: [{ name: "outer", sections: [{
            station: 0, outline: [{ point: [0, 0], corner: true }, ...at.map((i) => ({ point: [i, 1], mark: "rib" + i } as const))],
          }] }] },
        } },
        plate: {
          part: {
            ...plate,
            element: { ...plate.element, shape: {
              ...shape,
              outer: [...outer, ...at.map((i) => ({ x: i, y: 1 }))],
              holes: at.map((i) => [{ x: i, y: 0.2 }, { x: i, y: 0.4 }, { x: 0, y: 0.3 }]),
            } },
            form: { control: "press", rows: [
              { at: 0 }, { at: 1, shape: { ...shape, depth: 0.5 }, ports: each((i) => ["peg" + i, [i, 1, 0]]) },
            ] },
          },
          copies: at.map((i) => ({ key: "copy" + i })),
        },
        ...each((i) => ["fin" + i, { part: fin }]),
      },
      joins: each((i) => ["fin" + i, {
        type: "hinge", from: { use: "root", name: "seat" + i }, to: { use: "fin" + i, name: "pin" }, range: [-30, 30],
      }]),
      ports: each((i) => ["tip" + i, { use: "fin" + i, name: "pin" }]),
      sites: each((i) => ["pad" + i, { use: "root", name: "pad" + i }]),
      controls: each((i) => ["swing" + i, { joint: "fin" + i }]),
      lines: each((i) => ["stay" + i, {
        from: { at: { use: "root", name: "seat" + i } }, to: { at: { use: "fin" + i, name: "pin" } }, radius: 0.01,
      }]),
      covers: { skin: { parts: ["root", ...at.map((i) => "fin" + i)] }, rim: { parts: ["fin" + count] } },
      webs: { net: { lines: [
        [{ at: { use: "root", name: "seat1" } }], ...at.map((i) => [{ at: { use: "fin" + i, name: "pin" } }]),
      ] }, edge: { lines: [] } },
      totalKg: 5,
      outputs: at.map((i) => ({ channel: "glow" + i, factor: i, to: { type: "fill", part: "fin" + i, share: 0.5 } })),
      bends: [turn],
      rig: {
        couplings: at.map((i) => ({
          type: "line", id: "pull" + i, line: "stay" + i, leader: { of: "press" }, follower: { of: "fin" + i },
        })),
        symmetries: [{ ...mirror, parts: at.map((i) => ({ from: "fin" + i, to: "fin" + (count + 1 - i) })) }],
      },
    };
  };
  for (const count of [1, 3, 1]) {
    const result = AutoMovieGeometryModel.expandPartGroups(grouped(count), (finding) => assert.fail(finding.reason));
    assert.deepEqual(result, written(count));
  }
});

test("counted groups add fits and checks and extend the assembly's own by index", (): void => {
  const read = AutoMovieGeometryModel.createPartGroupReader();
  const told: IAutoMovieCompilerFinding[] = [];
  const expanded = read({
    type: "assembly", base: "beam", uses: { beam: { part: leaf({}) } }, joins: {},
    fits: [{ parts: ["beam", "key1"], depth: 0.1 }],
    relations: [
      { type: "apart", things: [], from: [] },
      { type: "on", things: ["beam"], of: "beam" },
    ],
    groups: [{
      index: "i", first: 1, count: { name: "keys", value: 2, least: 1, reason: "Whole keys." },
      each: {
        fits: [{ parts: ["beam", "key{i}"], depth: 0.2 }],
        relations: [{ type: "apart", things: ["key{i}"], from: ["beam"] }],
        relationThings: { 0: ["key{i}"], 1: ["key{i}"], 2: ["key{i}"] },
        relationFrom: { 0: ["key{i}"], 1: ["key{i}"] },
      },
    }],
  }, (finding) => told.push(finding));
  assert.deepEqual(expanded.fits, [
    { parts: ["beam", "key1"], depth: 0.1 },
    { parts: ["beam", "key1"], depth: 0.2 },
    { parts: ["beam", "key2"], depth: 0.2 },
  ]);
  assert.deepEqual(expanded.relations, [
    { type: "apart", things: ["key1", "key2"], from: ["key1", "key2"] },
    { type: "on", things: ["beam", "key1", "key2"], of: "beam" },
    { type: "apart", things: ["key1"], from: ["beam"] },
    { type: "apart", things: ["key2"], from: ["beam"] },
  ]);
  // The third index is a group's own relation, and the second takes no `from`.
  assert.deepEqual(
    told.map(({ kind, value }) => [kind, value]),
    [["reference", "2"], ["reference", "1"]],
  );
});

/** An assembly with one port for each member and a wrong count, and how often its members are counted. */
function counted(value: number) {
  let reads: number = 0;
  const part: IAutoMoviePartAssembly = {
    type: "assembly", base: "beam", uses: { beam: { part: leaf({}) } }, joins: {},
    groups: [{
      index: "i",
      get count() {
        ++reads;
        return { name: "ends", value, least: 1, reason: "Whole ends." };
      },
      each: { ports: { "end{i}": { use: "beam", name: "end{i}" } } },
    }, { index: "k", count: { name: "slots", value: 2.5, least: 1, reason: "Whole slots." } }],
  };
  return { part, reads: () => reads };
}

const wrap = (part: IAutoMoviePartAssembly): IAutoMoviePartAssembly => ({
  type: "assembly", base: "drawn", uses: { drawn: { part } }, joins: {}, forwardGroups: ["drawn"],
});

/** Read each wrapper and then its child, as an assembly does, with the findings of the child alone. */
function readAll(wrappers: readonly IAutoMoviePartAssembly[], share: boolean) {
  let read = AutoMovieGeometryModel.createPartGroupReader();
  return wrappers.map((wrapper) => {
    if (!share) read = AutoMovieGeometryModel.createPartGroupReader();
    const told: IAutoMovieCompilerFinding[] = [];
    const raised = read(wrapper, (finding) => assert.fail(finding.reason));
    const child = wrapper.uses.drawn!.part;
    assert.ok(child.type === "assembly");
    return { raised, child: read(child, (finding) => told.push(finding)), told };
  });
}

test("one reader expands a child that many wrappers forward once, and tells its findings at each", (): void => {
  for (const count of [1, 4, 8]) {
    const shared = counted(3);
    const apart = counted(3);
    const together = readAll(Array.from({ length: count }, () => wrap(shared.part)), true);
    const separate = readAll(Array.from({ length: count }, () => wrap(apart.part)), false);
    assert.equal(shared.reads(), 1);
    assert.equal(apart.reads(), count);
    assert.deepEqual(together, separate);
    for (const { raised, told } of together) {
      assert.deepEqual(Object.keys(raised.ports!), ["end0", "end1", "end2"]);
      assert.deepEqual(told.map(({ kind, segments, value }) => [kind, segments, value]),
        [["range", ["groups", 1, "count", "slots"], 2.5]]);
    }
  }
});

test("a child that reads its row is expanded for each row, and one that does not is shared", (): void => {
  const post = (row: IAutoMovieModelDeclaration.IExpression<string>): IAutoMoviePartAssembly => ({
    type: "assembly", base: "beam", uses: { beam: { part: leaf({}) } }, joins: {},
    groups: [{
      index: "k", count: { name: "pegs", value: 2, least: 1, reason: "Whole pegs." },
      each: { childPorts: { beam: { "peg{k}": { frame: { xyz: [row, { dimension: "{k}" }, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } } } },
    }],
  });
  const still = post(0);
  const read = AutoMovieGeometryModel.createPartGroupReader();
  const fail = (finding: IAutoMovieCompilerFinding): never => assert.fail(finding.reason);
  const { uses } = read({
    type: "assembly", base: "root", uses: { root: { part: leaf({}) } }, joins: {},
    groups: [{
      index: "row", count: { name: "rows", value: 2, least: 1, reason: "Whole rows." },
      each: { uses: { "own{row}": { part: post({ dimension: "{row}" }) }, "same{row}": { part: still } } },
    }],
  }, fail);
  const expand = (name: string): IAutoMoviePartAssembly => {
    const { part } = uses[name]!;
    assert.ok(part.type === "assembly");
    return read(part, fail);
  };
  for (const row of [0, 1]) {
    assert.deepEqual(expand("own" + row), AutoMovieGeometryModel.expandPartGroups(post(row), fail));
    const beam = expand("own" + row).uses.beam!.part;
    assert.ok(beam.type === "leaf");
    assert.deepEqual(beam.ports, { peg0: port(row, 0, 0), peg1: port(row, 1, 0) });
  }
  assert.equal(uses.same0!.part, still);
  assert.equal(expand("same0"), expand("same1"));
});

test("an edited count and its return expand as fresh declarations", (): void => {
  const first = counted(2);
  const read = AutoMovieGeometryModel.createPartGroupReader();
  const kept = read(first.part);
  for (const [value, names] of [[3, ["end0", "end1", "end2"]], [1, ["end0"]], [2, ["end0", "end1"]]] as const) {
    const edited = counted(value);
    const again = read(edited.part);
    assert.deepEqual(Object.keys(again.ports!), names);
    assert.deepEqual(again, AutoMovieGeometryModel.expandPartGroups(counted(value).part, () => undefined));
    assert.equal(edited.reads(), 1);
  }
  assert.equal(read(first.part), kept);
  assert.equal(first.reads(), 1);
});

test("a group charges before dense expansion, retries a refusal and reuses only completed declarations", () => {
  const refused = new Error("work exhausted");
  const charges: number[] = [];
  let visits = 0;
  let failing = true;
  const reader = AutoMovieGeometryModel.createPartGroupReader((count) => {
    charges.push(count);
    if (failing) throw refused;
  });
  const make = (value: number): IAutoMoviePartAssembly => ({
    type: "assembly", base: "root", uses: { root: { part: fin } }, joins: {},
    groups: [{ index: "i", count: { name: "fins", value, least: 0, reason: "Whole fins." },
      each: { get uses() { ++visits; return { "fin{i}": { part: fin } }; } } }],
  });
  for (const count of [8, 16, 8]) {
    charges.length = 0;
    const input = make(count);
    const before = visits;
    failing = true;
    assert.throws(() => reader(input), (error) => error === refused);
    assert.equal(visits, before);
    failing = false;
    const expanded = reader(input);
    assert.deepEqual(Object.keys(expanded.uses).sort(),
      ["root", ...Array.from({ length: count }, (_, i) => "fin" + i)].sort());
    assert.equal(visits - before, count);
    assert.equal(reader(input), expanded);
    assert.equal(visits - before, count);
    assert.deepEqual(charges, [count, count]);
    assert.deepEqual(expanded, AutoMovieGeometryModel.createPartGroupReader()(input));
  }
});

test("sparse, empty and parity branches charge only visited ordinals and count bodies", () => {
  const run = (value: number) => {
    const charges: number[] = [];
    const read = AutoMovieGeometryModel.createPartGroupReader((n) => charges.push(n));
    const expanded = read({
      type: "assembly", base: "root", uses: { root: { part: fin } }, joins: {},
      groups: [{ index: "i", count: { name: "rows", value, least: 0, reason: "Whole rows." },
        atFirst: { uses: { "first{i}": { part: fin } } },
        atMiddle: { uses: { "middle{i}": { part: fin } } },
        atLast: { uses: { "last{i}": { part: fin } } },
        empty: { uses: { empty: { part: fin } } },
        evenCount: { uses: { even: { part: fin } } },
        oddCount: { uses: { odd: { part: fin } } },
      }],
    });
    return [charges, Object.keys(expanded.uses).sort()];
  };
  assert.deepEqual(run(0), [[1, 1], ["empty", "even", "root"]]);
  assert.deepEqual(run(1), [[1, 1], ["first0", "last0", "middle0", "odd", "root"]]);
  assert.deepEqual(run(65537), [[1, 1, 1, 1], ["first0", "last65536", "middle32768", "odd", "root"]]);
});

test("nested reservation failure discards the partial parent and repeats the original visit order", () => {
  const source: IAutoMoviePartAssembly = {
    type: "assembly", base: "root", uses: { root: { part: fin } }, joins: {},
    groups: [{
      index: "row", count: { name: "rows", value: 2, least: 1, reason: "Rows" },
      each: { groups: [{
        index: "col", count: { name: "columns", value: 3, least: 1, reason: "Columns" },
        each: { uses: { "a{row}-{col}": { part: fin } } },
      }] },
    }],
  };
  const charges: number[] = [];
  const refused = new Error("second row");
  const expand = AutoMovieGeometryModel.createPartGroupReader((n) => {
    charges.push(n);
    if (charges.length === 3) throw refused;
  });
  assert.throws(() => expand(source), (error) => error === refused);
  assert.deepEqual(charges, [2, 3, 3]);
  const result = expand(source);
  assert.deepEqual(Object.keys(result.uses), ["a0-0", "a0-1", "a0-2", "a1-0", "a1-1", "a1-2", "root"]);
  assert.deepEqual(result, AutoMovieGeometryModel.createPartGroupReader()(source));
  assert.equal(expand(source), result);
  assert.deepEqual(charges, [2, 3, 3, 2, 3, 3]);
});
