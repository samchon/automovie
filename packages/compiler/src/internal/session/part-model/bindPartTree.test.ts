import { nclose } from "@automovie/config";
import type {
  IAutoMovieError,
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMoviePartCopy,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import type { IBoundPartTree } from "./IBoundPartTree";
import type { IPartModelSource } from "./IPartModelSource";
import { bindPartTree } from "./bindPartTree";
import { resolvePartDraw } from "./resolvePartDraw";

const source = { type: "estimate", reason: "test fixture" } as const;
const METRES = { width: "m", height: "m" } as const;

/** A post whose width and height a draw decides. Its port `end` lies that far along `+X` and `+Y`. */
const POST: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: {
      type: "box",
      width: { dimension: "width" },
      height: { dimension: "height" },
      depth: 0.1,
    },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports: {
    foot: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    end: {
      frame: {
        xyz: [{ dimension: "width" }, { dimension: "height" }, 0],
        xyzw: [0, 0, 0, 1],
      },
      accepts: "both",
    },
  },
};

/** Twice the width. */
const TWICE = { operator: "*", left: { dimension: "width" }, right: 2 } as const;

function band(minimum: number, maximum: number, unit: IAutoMovieModelBand["unit"] = "m"): IAutoMovieModelBand {
  return { minimum, maximum, unit, source };
}

function post(draw: Partial<IAutoMovieModelDraw>, use: Partial<IAutoMoviePartUse> = {}): IAutoMoviePartUse {
  return { part: POST, draw: { family: "post", units: METRES, ...draw }, ...use };
}

function refer(id: string, use: Partial<IAutoMoviePartUse> = {}): IAutoMoviePartUse {
  return { part: { type: "reference", target: "part-model", id }, ...use };
}

/** Stand these uses on one floor, each with its `foot` at the origin, and publish the port `end` of each by its name. */
function row(
  uses: Readonly<Record<string, IAutoMoviePartUse>>,
  use: Partial<IAutoMoviePartUse> = {},
): IAutoMoviePartUse {
  const names: readonly string[] = Object.keys(uses);
  return {
    part: {
      type: "assembly",
      base: "floor",
      uses: { ...uses, floor: { part: { type: "frame", ports: { foot: POST.ports["foot"]! } } } },
      joins: Object.fromEntries(
        names.filter((name) => uses[name]!.copies === undefined).map((name) => [
          name,
          { type: "fixed", from: { use: "floor", name: "foot" }, to: { use: name, name: "foot" } },
        ]),
      ),
      ports: Object.fromEntries(
        names.flatMap((name): [string, { use: string; name: string; key?: string }][] =>
          uses[name]!.copies?.map(({ key }) => [`${name}[${key}]`, { use: name, name: "end", key }]) ??
            [[name, { use: name, name: "end" }]]),
      ),
    },
    ...use,
  };
}

function copies(...keys: readonly string[]): readonly IAutoMoviePartCopy[] {
  return keys.map((key) => ({ key, frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }));
}

/** Prepare the first of these models and read where its ports lie, in the plane of `+X` and `+Y`. */
function read(
  models: Readonly<Record<string, IAutoMoviePartUse>>,
  ports: readonly string[] = ["end"],
): IRead {
  const runs: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  });
  try {
    const stored = compiler.parts.replace(
      Object.entries(models).map(([id, root]) => ({ type: "part-model", id, root })),
    );
    assert.ok(stored.success);
    const prepared = compiler.parts.prepare(Object.keys(models)[0]!, { ports, controls: [] });
    const warned: readonly string[] = (prepared.warnings ?? []).map(place);
    if (!prepared.success)
      return {
        at: {},
        refused: prepared.errors.map(place),
        warned,
        runs,
      };
    const pose = prepared.value.pose({});
    prepared.value.close();
    assert.ok(pose.success);
    return {
      at: Object.fromEntries(
        Object.entries(pose.value.ports).map(([name, { xyz }]) => [name, [xyz[0], xyz[1]]]),
      ),
      refused: [],
      warned,
      runs,
    };
  } finally {
    compiler.close();
  }
}

interface IRead {
  readonly at: Readonly<Record<string, readonly [number, number]>>;
  readonly refused: readonly string[];
  readonly warned: readonly string[];
  readonly runs: readonly string[];
}

/** The kind of a finding of the compiler and its place in the declaration. */
function place(finding: IAutoMovieError): string {
  assert.equal(finding.domain, "compiler");
  return "segments" in finding ? [finding.kind, ...finding.segments].join(".") : "";
}

function lies(actual: readonly number[] | undefined, expected: readonly number[]): void {
  assert.ok(
    actual !== undefined && expected.every((value, i) => nclose(actual[i]!, value, 1e-12)),
    `${actual?.join(", ")} against ${expected.join(", ")}`,
  );
}

describe("bindPartTree, the draw of a part", () => {
  test.each([2, 4])("removes the connections of %i absent uses without hiding bad names", (count) => {
    const base = post({ fixed: { width: 1, height: 1 } });
    const names = Array.from({ length: count }, (_, i) => `optional${i}`);
    const fixed = { use: "base", name: "foot" };
    const optional = (use: string) => ({ use, name: "end" });
    const entries = <T,>(create: (name: string) => T) =>
      Object.fromEntries(names.map((name) => [name, create(name)]));
    const model: IAutoMoviePartUse = {
      draw: { family: "option", units: {}, choices: { kind: { value: "bare", options: { bare: {}, full: {} } } } },
      part: {
        type: "assembly", base: "base",
        uses: {
          base,
          ...entries((name) => name === names[0]
            ? { ...base, copies: [] }
            : { ...base, when: { axis: "kind", option: "full" } }),
        },
        joins: entries((name) => ({ type: "fixed" as const, from: fixed, to: optional(name) })),
        ports: { end: fixed },
        sites: entries(optional),
        webs: entries((name) => ({ lines: [[{ at: fixed }], [{ at: optional(name) }]] })),
        bands: entries((name) => ({
          at: fixed, axis: { joint: name }, radius: 1, interval: [0, 1] as const,
          coaxialGap: 0, coaxialAngle: 0, material: "wood",
        })),
        lines: Object.fromEntries(names.map((name) => [`line${name}`, {
          from: { at: fixed }, to: { at: optional(name) }, radius: 0.01,
        }])),
        rig: { channels: [{ id: "stretch", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
        outputs: names.map((name) => ({
          channel: "stretch", factor: 1, to: { type: "scale", axis: "x", part: `line${name}` },
        })),
        fragments: [
          { id: "kept", uses: ["base", ...names], sites: names },
          { id: "lost", uses: [{ use: names[0]!, key: "one" }] },
        ],
      },
    };
    const models: IPartModelSource = { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) };
    const bound = bindPartTree("variant", model, models);
    assert.deepEqual(bound.errors, []);
    const part = bound.root.part;
    assert.ok(part.type === "assembly");
    assert.ok(model.part.type === "assembly");
    const bad = { ...model, part: { ...model.part, ports: { end: optional("typo") } } };
    assert.ok(read({ bad }).refused.some((reason) => reason.startsWith("reference.")));
    const result = read({ variant: model });
    assert.deepEqual({
      refused: result.refused, warned: result.warned, names: Object.keys(part.uses),
      connections: [part.joins, part.bands, part.webs, part.lines, part.sites, part.outputs],
      fragments: part.fragments,
    }, {
      refused: [], warned: [], names: ["base"],
      connections: [{}, {}, {}, {}, {}, []],
      fragments: [{ id: "kept", uses: ["base"], sites: [] }],
    });
  });

  test("follows laws, figures and the bands of a chosen option, also below another option", () => {
    lies(read({ post: post({ fixed: { width: 0.3 }, laws: { height: TWICE } }) }).at.end, [0.3, 0.6]);
    const kind = (value: "low" | "tall"): Partial<IAutoMovieModelDraw> => ({
      fixed: { width: 0.3 },
      unseeded: "midpoint",
      choices: {
        kind: {
          value,
          options: {
            low: { figures: { height: 0.2 } },
            tall: { choices: { size: { value: "large", options: {
              large: { bands: { height: band(2, 4) } },
              small: { bands: { height: band(1, 2) } },
            } } } },
          },
        },
      },
    });
    lies(read({ post: post(kind("low")) }).at.end, [0.3, 0.2]);
    lies(read({ post: post(kind("tall")) }).at.end, [0.3, 3]);
  });

  test("refuses a size past its limit, against a row or in another unit, where it is stated", () => {
    const sized: Partial<IAutoMovieModelDraw> = {
      fixed: { width: 0.3, height: 1 },
      limits: { height: { minimum: 0, maximum: 2, unit: "m", source: "test fixture" } },
      constraints: [{ terms: { height: 1, width: -2 }, minimum: 0, reason: "It is not wider than high." }],
    };
    assert.deepEqual(read({ post: post(sized) }).refused, []);
    assert.deepEqual(read({ post: post(sized, { values: { height: 3 } }) }).refused, ["range.root.values.height"]);
    assert.deepEqual(read({ post: post({ ...sized, fixed: { width: 0.3, height: 3 } }) }).refused, [
      "range.root.draw.fixed.height",
    ]);
    assert.deepEqual(read({ post: post(sized, { values: { width: 0.6 } }) }).refused, ["range.root.draw.constraints.0"]);
    assert.ok(
      read({ post: post({ fixed: { width: 0.3 }, unseeded: "midpoint", bands: { height: band(1, 2, "kg") } }) })
        .refused.includes("range.root.draw.bands.height"),
    );
  });

  test("binds a quantity of the enclosing draw in its unit before the laws that read it", () => {
    const rack = (dimension: "load" | "reach"): IAutoMoviePartUse =>
      row({ post: post({ laws: { height: TWICE } }, { bindings: { width: { dimension } } }) }, {
        draw: { family: "rack", units: { load: "kg", reach: "m" }, fixed: { load: 5, reach: 0.4 } },
      });
    lies(read({ rack: rack("reach") }, ["post"]).at.post, [0.4, 0.8]);
    assert.ok(read({ rack: rack("load") }, ["post"]).refused.includes("range.root.part.uses.post.bindings.width"));
  });

  test("keeps a size of its own from the size of the same name around it", () => {
    const rack: IAutoMoviePartUse = row(
      { post: post({ unseeded: "midpoint", bands: { width: band(1, 3), height: band(1, 5) } }) },
      { draw: { family: "rack", units: { width: "m" }, fixed: { width: 9 } } },
    );
    lies(read({ rack }, ["post"]).at.post, [2, 3]);
  });

  test("hands the values of a reference to the laws and limits of the model", () => {
    const model: IAutoMoviePartUse = post({
      fixed: { width: 0.3 },
      laws: { height: TWICE },
      limits: { width: { minimum: 0, maximum: 1, unit: "m", source: "test fixture" } },
    });
    const pair = (width: number): IAutoMoviePartUse => row({ plain: refer("post"), own: refer("post", { values: { width } }) });
    const { at } = read({ pair: pair(0.5), post: model }, ["plain", "own"]);
    lies(at.plain, [0.3, 0.6]);
    lies(at.own, [0.5, 1]);
    const { refused } = read({ pair: pair(2), post: model }, ["plain", "own"]);
    assert.equal(refused.length, 1);
    assert.ok(refused[0]!.startsWith("range.root.part.uses.own."), refused[0]);
  });

  test("compiles a model once for all who ask it for the same sizes", () => {
    const model: IAutoMoviePartUse = post({ fixed: { width: 0.3 }, laws: { height: TWICE } });
    const count = (widths: readonly number[]): number =>
      read({
        row: row(Object.fromEntries(widths.map((width, i) => [`p${i}`, refer("post", { values: { width } })]))),
        post: model,
      }, []).runs.filter((name) => name === "partModel.compile").length;
    // The row itself is one compile.
    assert.equal(count([0.5, 0.5]), 2);
    assert.equal(count([0.5, 0.5, 0.5, 0.5]), 2);
    assert.equal(count([0.5, 0.5, 0.6, 0.6]), 3);
  });

  test("draws what lies below a copy for each copy by its key", () => {
    const drawn: IAutoMoviePartUse = post({ bands: { width: band(1, 2), height: band(1, 2) } });
    const nested: IAutoMoviePartUse = {
      part: {
        type: "assembly",
        base: "post",
        uses: { post: drawn },
        joins: {},
        ports: { end: { use: "post", name: "end" }, foot: { use: "post", name: "foot" } },
      },
    };
    const names: readonly string[] = ["leg[a]", "leg[b]"];
    for (const leg of [nested, refer("nested")]) {
      const stand = (...keys: readonly string[]): IRead =>
        read({ stand: row({ leg: { ...leg, copies: copies(...keys) } }, { seed: 7 }), nested }, names);
      const { at, warned } = stand("a", "b");
      assert.deepEqual(warned, []);
      const [a, b] = names.map((name) => at[name]!);
      for (const value of [...a!, ...b!]) assert.ok(value >= 1 && value <= 2);
      assert.equal(new Set([...a!, ...b!]).size, 4);
      assert.deepEqual(stand("b", "a").at, at);
    }
  });

  test("stands a variant in the copies that choose it, together with what it is joined by", () => {
    const flag: IAutoMoviePartUse = post({ fixed: { width: 1, height: 1 } }, { when: { axis: "kind", option: "flagged" } });
    const mast = (value: "bare" | "flagged"): IAutoMoviePartUse => ({
      draw: { family: "mast", units: {}, choices: { kind: { value, options: { bare: {}, flagged: {} } } } },
      part: {
        type: "assembly",
        base: "post",
        uses: { post: post({ fixed: { width: 0.1, height: 3 } }), flag },
        joins: { top: { type: "fixed", from: { use: "post", name: "end" }, to: { use: "flag", name: "end" } } },
        ports: { end: { use: "post", name: "end" }, tip: { use: "flag", name: "end" } },
      },
    });
    lies(read({ mast: mast("flagged") }, ["end", "tip"]).at.tip, [0.1, 3]);
    const bare: IRead = read({ mast: mast("bare") });
    assert.deepEqual(bare.refused, []);
    lies(bare.at.end, [0.1, 3]);
    assert.equal(read({ mast: mast("bare") }, ["tip"]).refused.length, 1);
    // Nothing is chosen on this axis, so the test cannot hold.
    const lost: IAutoMoviePartUse = row({ post: post({ fixed: { width: 1, height: 1 } }), flag });
    assert.ok(read({ lost }, ["post"]).refused.includes("reference.root.part.uses.flag.when.axis"));
  });

  test.each([8, 16])("one draw per unseeded part for %i mixed choices and bands", (n) => {
    let calls = 0;
    for (let i = 0; i < n; ++i) {
      const result = resolvePartDraw({
        get family() { ++calls; return "post"; },
        units: METRES,
        bands: { width: band(1, 3), height: band(1, 2, "kg") },
        choices: { size: { options: { small: {}, large: {} } } },
      }, undefined, {});
      assert.ok(result.errors.some((error) => error.kind === "range"));
      assert.ok(result.warnings.some((warning) => warning.kind === "missing"));
    }
    assert.equal(calls, n);
  });

  test.each([8, 16])("bounds facts reads for a ring of %i references reached by a chain", (n) => {
    const costs: number[] = [];
    for (const seeded of [false, true]) {
      let reads = 0;
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (name === "partModel.facts" && (type === "execute" || type === "reuse")) ++reads;
        },
      });
      const models: IAutoMoviePartModel[] = Array.from({ length: n }, (_, i) => ({
        type: "part-model", id: `p${i}`,
        root: refer(`p${(i + 1) % n}`, seeded && i === 2 ? { seed: 9 } : {}),
      }));
      models.push({ type: "part-model", id: "start", root: refer("p0") });
      assert.ok(compiler.parts.replace(models).success);
      const first = compiler.parts.appearance("start");
      assert.ok(!first.success);
      costs.push(reads);
      assert.deepEqual(compiler.parts.appearance("start"), first);
      assert.equal(reads, costs.at(-1));
      assert.ok(compiler.parts.update({
        type: "part-model", id: `p${n - 1}`, root: post({ fixed: { width: 1, height: 1 } }),
      }).success);
      assert.ok(compiler.parts.appearance("start").success);
      assert.ok(compiler.parts.update(models[n - 1]!).success);
      assert.deepEqual(compiler.parts.appearance("start"), first);
    }
    assert.deepEqual(costs, [n, n]);
  });

  test.each([8, 16])("shares the suffixes of %i references across outlines and edits", (length) => {
    let reads = 0;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (name === "partModel.facts" && (type === "execute" || type === "reuse")) ++reads;
      },
    });
    const chain = (last: IAutoMoviePartUse): IAutoMoviePartModel[] =>
      Array.from({ length }, (_, i) => ({
        type: "part-model", id: `p${i}`,
        root: i === length - 1 ? last : refer(`p${i + 1}`, i === 0 ? { seed: 101 } : {}),
      }));
    const changed = post({ fixed: { width: 1, height: 2 } });
    const counts: number[] = [];
    for (const last of [
      post({ bands: { width: band(1, 2), height: band(1, 2) } }),
      changed, refer("p1"), changed,
    ]) {
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      const models = chain(last);
      assert.ok(compiler.parts.replace(models).success && fresh.parts.replace(models).success);
      reads = 0;
      const answer = compiler.parts.appearance("p0");
      assert.deepEqual(answer, fresh.parts.appearance("p0"));
      assert.equal(answer.success, last.part.type !== "reference", JSON.stringify(answer.success ? [] : answer.errors));
      if (answer.success) counts.push(reads);
    }
    assert.ok(counts[0]! > 0 && counts.every((n) => n <= 2 * length), JSON.stringify(counts));
  });

  test("reads the declared tree of a model once, however long the chain that leads to it", () => {
    const LENGTH: number = 8;
    const model = (i: number, width: number): IAutoMoviePartModel => ({
      type: "part-model",
      id: `m${i}`,
      root: i === LENGTH - 1 ? post({ bands: { width: band(width, 2 * width), height: band(1, 2) } }) : row({ next: refer(`m${i + 1}`) }),
    });
    const chain = (width: number): IAutoMoviePartModel[] => Array.from({ length: LENGTH }, (_, i) => model(i, width));
    const runs: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    const fresh = new AutoMovieCompiler({ capacity: 0 });
    const made = (): readonly number[] => {
      for (const id of ["m0", "m3"]) assert.deepEqual(compiler.parts.appearance(id), fresh.parts.appearance(id));
      const names: readonly string[] = runs.splice(0);
      return ["partModel.facts", "partModel.outline"].map((name) => names.filter((one) => one === name).length);
    };
    try {
      for (const one of [compiler, fresh]) assert.ok(one.parts.replace(chain(1)).success);
      // Every model but the first is referred to. A walk for each of them would read 28 trees.
      assert.deepEqual(made(), [LENGTH - 1, LENGTH - 1]);
      // Another band says nothing else of the model, so nobody outlines again.
      for (const one of [compiler, fresh]) assert.ok(one.parts.update(model(LENGTH - 1, 3)).success);
      assert.deepEqual(made(), [1, 0]);
      const settled: IAutoMoviePartModel = { ...model(LENGTH - 1, 3), root: post({ fixed: { width: 1, height: 1 } }) };
      for (const one of [compiler, fresh]) assert.ok(one.parts.update(settled).success);
      assert.deepEqual(made(), [1, LENGTH - 1]);
    } finally {
      compiler.close();
      fresh.close();
    }
  });

  test("reads the joins of an assembly and what stands around it once", () => {
    let joined: number = 0;
    let read: number = 0;
    const models: IPartModelSource = { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) };
    const bind = (uses: number, levels: number): IBoundPartTree => {
      joined = read = 0;
      const names: readonly string[] = Array.from({ length: uses }, (_, i) => `u${i}`);
      const rack = row(Object.fromEntries(names.map((name) => [name, post({}, { copies: copies("a", "b") })])));
      assert.ok(rack.part.type === "assembly");
      const joins = Object.fromEntries(names.map((name) => [name, {
        type: "fixed" as const,
        get from() {
          ++joined;
          return { use: "floor", name: "foot" };
        },
        to: { use: name, name: "foot", key: "b" },
      }]));
      let root: IAutoMoviePartUse = { ...rack, part: { ...rack.part, joins } };
      for (let i: number = 0; i < levels; ++i) root = row({ inner: root });
      const values = Object.defineProperty({}, "width", { enumerable: true, get: () => ++read && 1 });
      return bindPartTree("rack", root, models, { values, units: METRES });
    };
    const once = bind(1, 0);
    const [ways, reads] = [joined, read];
    const many = bind(6, 0);
    assert.equal(joined, 6 * ways);
    // A copy with a frame and a join is told still, and one without a join is not.
    assert.deepEqual([once, many].map(({ errors }) => errors.filter(({ kind }) => kind === "conflict").map(({ value }) => value)), [
      ["b"], Array.from({ length: 6 }, () => "b"),
    ]);
    bind(1, 5);
    assert.equal(read, reads);
  });

  test("propagates copy detail on non-reference leaves and lends frozen appearance answers on warm reads (R-C8)", () => {
    const models: IPartModelSource = { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) };
    const leafUse: IAutoMoviePartUse = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          material: "wood",
          weight: { type: "measured", kg: 1 },
        },
        ports: {},
      },
      copies: [
        { key: "plain" },
        { key: "fine", detail: "high" },
      ],
    };
    const bound = bindPartTree("rack", row({ item: leafUse }), models);
    assert.equal(bound.copies.get(JSON.stringify(["rack", "item[plain]"]))?.detail, undefined);
    assert.equal(bound.copies.get(JSON.stringify(["rack", "item[fine]"]))?.detail, "high");

    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([{ type: "part-model", id: "tile", root: post({ fixed: { width: 1, height: 1 } }) }]).success);
      const first = compiler.parts.appearance("tile");
      const second = compiler.parts.appearance("tile");
      assert.ok(first.success && second.success);
      assert.deepEqual(second.value, first.value);
      // Immutable subtrees without mutable buffers are lent frozen rather than deep-copied.
      assert.ok(Object.isFrozen(first.value.materials));
      assert.equal(second.value.materials, first.value.materials);
    } finally {
      compiler.close();
    }
  });

  test("warns on missing high-detail drawings while keeping low/high physical parity and leaf form controls", () => {
    const runs: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    try {
      const boxLeaf = (form?: IAutoMoviePartLeaf["form"]): IAutoMoviePartLeaf => ({
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.4, height: 0.3, depth: 0.2 },
          weight: { type: "measured", kg: 1 },
          color: "#808080",
          roughness: 0.5,
        },
        ports: {
          end: { frame: { xyz: [0.2, 0.3, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
        ...(form ? { form } : {}),
      });
      const formLeaf: IAutoMoviePartLeaf = boxLeaf({
        control: "flex",
        rows: [
          { at: 0 },
          { at: 1, shape: { type: "box", width: 0.5, height: 0.25, depth: 0.2 } },
        ],
      });
      assert.ok(
        compiler.parts.replace([
          { type: "part-model", id: "crate-low", root: { part: boxLeaf(), detail: "low" } },
          { type: "part-model", id: "crate-high", root: { part: boxLeaf(), detail: "high" } },
          { type: "part-model", id: "flex-leaf", root: { part: formLeaf } },
        ]).success,
      );

      // Physical pose is identical across low and high detail, with zero missing-drawing warnings on prepare.
      const lowReader = compiler.parts.prepare("crate-low", { ports: ["end"], controls: [] });
      const highReader = compiler.parts.prepare("crate-high", { ports: ["end"], controls: [] });
      assert.ok(lowReader.success && highReader.success);
      assert.equal(highReader.warnings ?? undefined, undefined);
      const lowPose = lowReader.value.pose({});
      const highPose = highReader.value.pose({});
      lowReader.value.close();
      highReader.value.close();
      assert.ok(lowPose.success && highPose.success);
      assert.deepEqual(highPose.value, lowPose.value);

      // High-detail appearance emits the missing-drawing warning and shares its cached query with model.product("scene").
      runs.length = 0;
      const lowApp = compiler.parts.appearance("crate-low");
      const highApp = compiler.parts.appearance("crate-high");
      const viaModel = compiler.model.product(
        { type: "reference", target: "part-model", id: "crate-high" },
        { type: "scene" },
      );
      assert.ok(lowApp.success && highApp.success && viaModel.success);
      assert.equal((lowApp.warnings ?? []).some((w) => w.kind === "missing"), false);
      assert.ok(
        (highApp.warnings ?? []).some(
          (w) => w.kind === "missing" && w.reason.includes("High detail requested"),
        ),
      );
      assert.equal(viaModel.value.materials, highApp.value.materials);
      assert.equal(runs.filter((n) => n === "partModel.appearance").length, 2);

      // Leaf form control registers cleanly through compiler.parts.prepare with its warning preserved.
      const flexReader = compiler.parts.prepare("flex-leaf", { ports: ["end"], controls: ["flex"] });
      assert.ok(flexReader.success);
      const flexPose = flexReader.value.pose({ flex: 0.5 });
      flexReader.value.close();
      assert.ok(flexPose.success);
      assert.equal(flexPose.value.values.flex, 0.5);

      // Leaf yields (77c5af6131f) publish through compiler.model.product("yields") on part-model references.
      const softLeaf: IAutoMoviePartLeaf = {
        ...boxLeaf(),
        yields: {
          type: "squeeze",
          area: 0.01,
          greatest: 0.05,
          readings: [{ load: 20, depth: 0.02 }],
          source: "test fixture",
        },
      };
      assert.ok(
        compiler.parts.replace([
          { type: "part-model", id: "cushion", root: { part: softLeaf } },
        ]).success,
      );
      const yieldsProduct = compiler.model.product(
        { type: "reference", target: "part-model", id: "cushion" },
        { type: "yields" },
      );
      assert.ok(yieldsProduct.success);
      const yielded = Object.values(yieldsProduct.value);
      assert.equal(yielded.length, 1);
      assert.equal(yielded[0]?.type, "squeeze");
    } finally {
      compiler.close();
    }
  });

  test("preserves use.mirror and use.course across binding, reuses one compile per course, and rejects copies+course", () => {
    const model: IAutoMoviePartUse = post({ fixed: { width: 0.3 }, laws: { height: TWICE } });

    // Mirrored inline and referenced uses flip +X ports across x = 0 after draw binding.
    const mirrored = read(
      {
        pair: row({
          inline: post({ fixed: { width: 0.3 }, laws: { height: TWICE } }, { mirror: "x" }),
          ref: refer("post", { values: { width: 0.4 }, mirror: "x" }),
        }),
        post: model,
      },
      ["inline", "ref"],
    );
    assert.deepEqual(mirrored.refused, []);
    lies(mirrored.at.inline, [-0.3, 0.6]);
    lies(mirrored.at.ref, [-0.4, 0.8]);

    // A course repeating a bound reference passes bound values to every copy and compiles the referenced model once.
    const courseAssembly: IAutoMoviePartUse = {
      part: {
        type: "assembly",
        base: "floor",
        uses: {
          floor: { part: { type: "frame", ports: { foot: POST.ports["foot"]! } } },
          rung: refer("post", {
            values: { width: 0.5 },
            course: {
              shape: { type: "line", along: "z", align: "min", length: 2 },
              count: 5,
            },
          }),
        },
        joins: {},
        ports: {
          first: { use: "rung", name: "end", key: "0" },
          last: { use: "rung", name: "end", key: "4" },
        },
      },
    };
    const coursed = read({ ladder: courseAssembly, post: model }, ["first", "last"]);
    assert.deepEqual(coursed.refused, []);
    lies(coursed.at.first, [0.5, 1]);
    lies(coursed.at.last, [0.5, 1]);
    // 1 compile for `ladder` + 1 compile for `post` shared across all 5 course copies.
    assert.equal(coursed.runs.filter((n) => n === "partModel.compile").length, 2);

    // Declaring both copies and course on one use is refused as a conflict rather than silently dropped.
    const both: IAutoMoviePartUse = {
      part: {
        type: "assembly",
        base: "floor",
        uses: {
          floor: { part: { type: "frame", ports: { foot: POST.ports["foot"]! } } },
          bad: refer("post", {
            copies: copies("a"),
            course: {
              shape: { type: "line", along: "z", align: "min", length: 1 },
              count: 2,
            },
          }),
        },
        joins: {},
        ports: {},
      },
    };
    const conflict = read({ bad: both, post: model }, []);
    assert.ok(conflict.refused.some((entry) => entry.startsWith("conflict.")), JSON.stringify(conflict.refused));

    // When-gated absent uses also drop dependent lights, lines and look outputs cleanly.
    const lampUse: IAutoMoviePartUse = post(
      { fixed: { width: 0.2, height: 0.2 } },
      { when: { axis: "kind", option: "lit" } },
    );
    const fixture = (value: "dark" | "lit"): IAutoMoviePartUse => ({
      draw: { family: "fixture", units: {}, choices: { kind: { value, options: { dark: {}, lit: {} } } } },
      part: {
        type: "assembly",
        base: "post",
        uses: { post: post({ fixed: { width: 0.1, height: 1 } }), lamp: lampUse },
        joins: { top: { type: "fixed", from: { use: "post", name: "end" }, to: { use: "lamp", name: "foot" } } },
        ports: { end: { use: "post", name: "end" } },
        rig: { channels: [{ id: "glow", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
        lights: {
          bulb: {
            type: "point",
            color: { r: 1, g: 1, b: 1, a: null, hex: "#ffffff" },
            intensity: 10,
            range: 5,
            at: { use: "lamp", name: "end" },
          },
        },
        outputs: [
          { channel: "glow", factor: 1, to: { type: "look", part: "lamp", property: "emission" } },
          { channel: "glow", factor: 1, to: { type: "light", light: "bulb", property: "emission" } },
        ],
      },
    });
    assert.deepEqual(read({ fixture: fixture("dark") }, ["end"]).refused, []);
    assert.deepEqual(read({ fixture: fixture("lit") }, ["end"]).refused, []);
  });

  test("warns of each size and choice that has no seed, once, and still refuses what is wrong", () => {
    const loose: Partial<IAutoMovieModelDraw> = {
      bands: { width: band(1, 2) },
      choices: { kind: { options: { a: { bands: { height: band(1, 3) } }, b: { bands: { height: band(5, 7) } } } } },
    };
    const seedless: IRead = read({ stand: row({ leg: post(loose, { copies: copies("a", "b") }) }) }, ["leg[a]", "leg[b]"]);
    assert.deepEqual([...seedless.warned].sort(), [
      "missing.root.part.uses.leg.draw.bands.height",
      "missing.root.part.uses.leg.draw.bands.width",
      "missing.root.part.uses.leg.draw.choices.kind",
    ]);
    lies(seedless.at["leg[a]"], [1.5, 2]);
    assert.deepEqual(read({ post: post(loose, { seed: 3 }) }).warned, []);
    const wrong: IRead = read({
      post: post({ ...loose, constraints: [{ terms: { width: 1 }, minimum: 9, reason: "It cannot be met." }] }),
    });
    assert.deepEqual(wrong.refused, ["range.root.draw.bands.width"]);
  });
});
