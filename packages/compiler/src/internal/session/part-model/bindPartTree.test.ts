import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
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
import { createJobTrial } from "../../job/createJobTrial";
import { TrialExhausted } from "../../job/TrialExhausted";
import { checkPartSlot } from "./checkPartSlot";
import { createPartGroupReader } from "./createPartGroupReader";
import { projectPartStructure } from "./projectPartStructure";
import { readPartFacts } from "./readPartFacts";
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
  inspect?: (errors: readonly IAutoMovieError[]) => void,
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
    inspect?.(prepared.success ? [] : prepared.errors);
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
  test("binds generated references and their seeds through edits and undo", () => {
    const floor = row({});
    assert.ok(floor.part.type === "assembly");
    const initial = floor.part;
    const stand = (value: number): IAutoMoviePartUse => ({
      part: {
        ...initial,
        groups: [{
          index: "i", first: 1,
          count: { name: "legs", value, least: 0, most: 2, reason: "At most two legs fit." },
          each: {
            uses: { "leg{i}": refer("post{i}") },
            joins: { "leg{i}": {
              type: "fixed", from: { use: "floor", name: "foot" }, to: { use: "leg{i}", name: "foot" },
            } },
            ports: { "leg{i}": { use: "leg{i}", name: "end" } },
          },
        }],
      },
    });
    const generated = stand(2);
    assert.deepEqual(readPartFacts(generated).references, [
      { id: "post1", reached: true }, { id: "post2", reached: true },
    ]);
    assert.deepEqual(readPartFacts(stand(0)).references, []);
    const alias = refer("stand", { seed: 41 });
    const post1 = post({ bands: { width: band(1, 2), height: band(2, 3) } });
    using compiler = new AutoMovieCompiler();
    for (const [count, height] of [[2, 4], [1, 4], [2, 5], [2, 4]] as const) {
      const post2 = post({ fixed: { width: 2, height } });
      const models = { alias, stand: stand(count), post1, post2 };
      const names = count === 1 ? ["leg1"] : ["leg1", "leg2"];
      const explicit = row({ leg1: refer("post1"), ...(count === 2 && { leg2: refer("post2") }) });
      const oracle = read({ ...models, stand: explicit }, names);
      assert.deepEqual(oracle.refused, []);
      assert.deepEqual(oracle.warned, []);
      assert.ok(compiler.parts.replace(Object.entries(models).map(([id, root]) => ({
        type: "part-model", id, root,
      }))).success);
      const ready = compiler.parts.prepare("alias", { ports: names, controls: [] });
      assert.ok(ready.success);
      assert.deepEqual(ready.warnings ?? [], []);
      try {
        const pose = ready.value.pose({});
        assert.ok(pose.success);
        for (const name of names)
          assert.deepEqual(pose.value.ports[name]!.xyz, [...oracle.at[name]!, 0]);
        if (count === 2) assert.deepEqual(pose.value.ports.leg2!.xyz, [2, height, 0]);
      } finally {
        ready.value.close();
      }
    }
  });

  test("selects one carrier at either angular boundary and between them without changing the public port", () => {
    const floor = row({});
    assert.ok(floor.part.type === "assembly");
    const branch = (
      id: string, enabled: NonNullable<IAutoMoviePartAssembly.IGroup["enabled"]>, value = 1,
    ): IAutoMoviePartAssembly.IGroup => ({
      enabled, index: "i",
      count: { name: "carriers", value, least: 1, most: 1, reason: "A single carrier supports the end." },
      each: {
        uses: { arm: refer(id) },
        joins: { mount: { type: "fixed", from: { use: "floor", name: "foot" }, to: { use: "arm", name: "foot" } } },
        ports: { end: { use: "arm", name: "end" } },
      },
    });
    using compiler = new AutoMovieCompiler();
    for (const [angle, id, height] of [
      [30, "low", 1], [45, "middle", 2], [60, "high", 3], [45, "middle", 2], [30, "low", 1],
    ] as const) {
      const past = { operator: ">", left: angle, right: 30 } as const;
      const before = { operator: ">", left: 60, right: angle } as const;
      const root: IAutoMoviePartUse = {
        part: {
          ...floor.part,
          groups: [
            branch("low", { operator: "-", left: 1, right: past }),
            branch("middle", { operator: "*", left: past, right: before }),
            branch("high", { operator: "-", left: 1, right: before }),
            branch("absent", 0, -1),
          ],
        },
      };
      assert.deepEqual(readPartFacts(root).references, [{ id, reached: true }]);
      assert.ok(compiler.parts.replace([
        { type: "part-model", id: "stand", root },
        { type: "part-model", id, root: post({ fixed: { width: 1, height } }) },
      ]).success);
      const ready = compiler.parts.prepare("stand", { ports: ["end"], controls: [] });
      assert.ok(ready.success);
      try {
        const pose = ready.value.pose({});
        assert.ok(pose.success);
        assert.deepEqual(pose.value.ports.end!.xyz, [1, height, 0]);
      } finally {
        ready.value.close();
      }
    }
  });

  test("forwards generated ports through two assemblies as the child count changes and returns", () => {
    const wrap = (child: IAutoMoviePartUse): IAutoMoviePartUse => ({
      part: { type: "assembly", base: "child", uses: { child }, joins: {}, forwardGroups: ["child"] },
    });
    const floor = row({});
    assert.ok(floor.part.type === "assembly");
    using compiler = new AutoMovieCompiler();
    for (const value of [2, 1, 2]) {
      const root = wrap(wrap({ part: { ...floor.part, groups: [{
        index: "i", first: 1, count: { name: "posts", value, least: 1, most: 2, reason: "One or two posts." },
        each: {
          uses: { "post{i}": refer("post{i}") },
          joins: { "post{i}": {
            type: "fixed", from: { use: "floor", name: "foot" }, to: { use: "post{i}", name: "foot" },
          } },
          ports: { "top{i}": { use: "post{i}", name: "end" } },
        },
      }] } }));
      const heights = Array.from({ length: value }, (_, i) => i + 1);
      assert.deepEqual(readPartFacts(root).references, heights.map((i) => ({ id: `post${i}`, reached: true })));
      assert.ok(compiler.parts.replace([
        { type: "part-model", id: "rack", root },
        ...heights.map((height) => ({
          type: "part-model" as const, id: `post${height}`, root: post({ fixed: { width: 1, height } }),
        })),
      ]).success);
      const ready = compiler.parts.prepare("rack", { ports: heights.map((i) => `top${i}`), controls: [] });
      assert.ok(ready.success);
      assert.deepEqual(ready.warnings ?? [], []);
      try {
        const pose = ready.value.pose({});
        assert.ok(pose.success);
        for (const i of heights) assert.deepEqual(pose.value.ports[`top${i}`]!.xyz, [1, i, 0]);
      } finally {
        ready.value.close();
      }
    }
  });

  test("expands a shared nested group once and reports every occurrence at its own path", () => {
    const floor = row({});
    assert.ok(floor.part.type === "assembly");
    let counts = 0;
    const shared: IAutoMoviePartUse = {
      part: { ...floor.part, groups: [{
        index: "i",
        get count() {
          ++counts;
          return { name: "pins", value: -2, least: 0, reason: "Pins are counted." };
        },
        each: { uses: { "pin{i}": refer("unreachable") } },
      }] },
    };
    const rail = row({ left: shared, right: shared });
    assert.ok(rail.part.type === "assembly");
    for (const forwardGroups of [undefined, ["left", "right"]]) {
      counts = 0;
      const result = bindPartTree("rail", { part: { ...rail.part, forwardGroups } }, {
        resolve: () => assert.fail("An invalid count must not enter the template."),
        outline: () => ({ cyclic: false, draws: false }),
      });
      assert.equal(counts, 1);
      assert.deepEqual(result.errors.map(({ segments, value }) => [segments, value]),
        ["left", "right"].map((name) => [
          ["root", "part", "uses", name, "part", "groups", 0, "count", "pins"], -2,
        ]));
    }
  });

  test("keeps a shared count failure at the draw and independent constraints at their groups", () => {
    const floor = row({});
    assert.ok(floor.part.type === "assembly");
    const reason = "Each rail needs one to three pins.";
    const models: IPartModelSource = {
      resolve: () => null, outline: () => ({ cyclic: false, draws: false }),
    };
    for (const value of [0, 1.5, 4]) for (const support of [false, true]) for (const nested of [false, true]) {
      const limits = {
        pins: { minimum: 1, maximum: 3, unit: "", source: reason, required: true, whole: true },
      } as const;
      const draw: IAutoMovieModelDraw = {
        family: "rails", units: { pins: "" }, fixed: { pins: value },
        choices: { kind: { value: "rail", options: {
          rail: nested ? { choices: { style: { value: "short", options: {
            long: { limits: { pins: { ...limits.pins, maximum: 6 } } },
            short: { limits },
          } } } } : { limits },
        } } },
      };
      const count = { name: "pins", value, least: 1, most: 3, reason };
      const result = bindPartTree("rail", {
        ...(!support && { draw }),
        part: {
          ...floor.part,
          uses: { floor: { ...floor.part.uses.floor!, ...(support && { draw }) } },
          groups: [
            { index: "i", count, each: { uses: { "pin{i}": refer("unused") } } },
            { index: "j", count: { ...count, reason: "A distinct constraint." }, each: {} },
            { index: "k", count: { ...count, name: "ends" }, each: {} },
            { index: "m", count: { ...count, least: 2 }, each: {} },
          ],
        },
      }, models);
      const original = [["root", ...(support ? ["part", "uses", "floor"] : []), "draw", "fixed", "pins"], value];
      const independent = [
        [["root", "part", "groups", 1, "count", "pins"], value],
        [["root", "part", "groups", 2, "count", "ends"], value],
        [["root", "part", "groups", 3, "count", "pins"], value],
      ];
      assert.deepEqual(result.errors.map((error) => [error.segments, error.value]),
        support ? [...independent, original] : [original, ...independent]);
    }
  });

  test("applies a child drawing without a group and leaves the shared leaf unchanged", () => {
    const leg = post({ fixed: { width: 1, height: 2 } });
    const stand = row({ front: leg, back: leg });
    assert.ok(stand.part.type === "assembly");
    const drawing = { type: "bevel", width: 1, height: 2, depth: 0.1, inset: 0.01 } as const;
    const result = bindPartTree("stand", {
      part: { ...stand.part, childDrawings: { front: drawing } },
    }, { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) });
    assert.deepEqual(result.errors, []);
    const bound = result.root.part;
    assert.ok(bound.type === "assembly");
    const front = bound.uses.front!.part;
    const back = bound.uses.back!.part;
    assert.ok(front.type === "leaf" && back.type === "leaf");
    assert.deepEqual(front.drawing, drawing);
    assert.equal(back.drawing, undefined);
    assert.equal(POST.drawing, undefined);
  });

  test("projects the structure of generated descendants without losing literal use names", () => {
    const floor = row({});
    assert.ok(floor.part.type === "assembly");
    const base = floor.part;
    const projected = (color: string) => projectPartStructure({
      part: {
        ...base,
        groups: [{
          count: { name: "panels", value: 1, least: 1, reason: "One panel is required." },
          index: "i",
          each: { uses: {
            ["__proto__"]: {
              part: { ...base, groups: [{
                count: { name: "legs", value: 2, least: 1, reason: "One leg is required." },
                index: "j",
                each: { uses: { "leg{j}": { part: { ...POST, element: { ...POST.element, color } } } } },
              }] },
            },
          } },
        }],
      },
    }, createPartGroupReader());
    const before = projected("#123456");
    assert.deepEqual(projected("#abcdef"), before);
    assert.ok(before.part.type === "assembly");
    assert.ok(Object.hasOwn(before.part.uses, "__proto__"));
    const nested = before.part.uses["__proto__"]!.part;
    assert.ok(nested.type === "assembly");
    assert.deepEqual(Object.keys(nested.uses), ["floor", "leg0", "leg1"]);
  });

  test("drops a forwarded generated port only while its source is disabled", () => {
    const floor = row({});
    assert.ok(floor.part.type === "assembly");
    const outer: IAutoMoviePartUse = {
      part: {
        type: "assembly", base: "child", uses: { child: refer("stand") }, joins: {},
        ports: { end: { use: "child", name: "foot0" } },
      },
    };
    for (const enabled of [1, 0, 1]) {
      const child: IAutoMoviePartUse = {
        part: {
          ...floor.part,
          groups: [{
            count: { name: "feet", value: 1, least: 1, reason: "One foot is required." },
            index: "i",
            each: { ports: { "foot{i}": { use: "floor", name: "foot", enabled } } },
          }],
        },
      };
      const tree = bindPartTree("outer", outer, {
        resolve: (id) => id === "stand" ? child : null,
        outline: () => ({ cyclic: false, draws: false }),
      });
      assert.deepEqual(tree.errors, []);
      assert.ok(tree.root.part.type === "assembly");
      assert.deepEqual(Object.keys(tree.root.part.ports ?? {}), enabled ? ["end"] : []);
    }
  });

  test("resolves a measured guard before binding a mount or merging its export", () => {
    const present = { operator: ">", left: { dimension: "count" }, right: 0 } as const;
    const absent = { operator: "-", left: 1, right: present } as const;
    const support = row({ panel: { ...refer("panel"), enabled: present } });
    assert.ok(support.part.type === "assembly");
    const root: IAutoMoviePartUse = {
      draw: {
        family: "panels", units: { count: "" },
        limits: { count: { minimum: 1, maximum: 3, unit: "", source, required: true, whole: true } },
      },
      part: {
        ...support.part,
        ports: {
          ...support.part.ports,
          edge: { use: "panel", name: "end", enabled: present },
        },
        variants: [{ when: [], ports: { edge: { use: "floor", name: "foot", enabled: absent } } }],
      },
    };
    for (const count of [2, 0, 1.5, 4, 2]) {
      const resolved: string[] = [];
      const result = bindPartTree("rail", root, {
        resolve: (id) => {
          resolved.push(id);
          return post({ fixed: { width: 1, height: 2 } });
        },
        outline: () => ({ cyclic: false, draws: false }),
      }, { values: { count }, units: { count: "" } });
      const active = count === 2;
      const part = result.root.part;
      assert.ok(part.type === "assembly");
      assert.equal(Object.hasOwn(part.uses, "panel"), active);
      assert.equal(Object.hasOwn(part.joins, "panel"), active);
      assert.equal(Object.hasOwn(part.ports!, "panel"), active);
      assert.deepEqual(part.ports!.edge, active
        ? { use: "panel", name: "end" } : { use: "floor", name: "foot" });
      assert.equal(resolved.includes("panel"), active);
      assert.equal(result.errors.length, active ? 0 : 1);
    }
  });

  test("keeps a failed numerical condition at its source and skips choices that omit it", () => {
    const original = row({});
    assert.ok(original.part.type === "assembly");
    const root: IAutoMoviePartUse = {
      draw: {
        family: "panel", units: {},
        choices: { kind: { value: "open", options: { open: {}, shut: {} } } },
      },
      part: {
        ...original.part,
        ports: {
          bad: { use: "floor", name: "foot", enabled: 2 },
          hidden: {
            use: "floor", name: "foot", enabled: { dimension: "missing" },
            when: { axis: "kind", option: "shut" },
          },
          safe: { use: "floor", name: "foot", enabled: 1 },
        },
      },
    };
    const result = bindPartTree("panel", root, {
      resolve: () => null,
      outline: () => ({ cyclic: false, draws: false }),
    });
    assert.deepEqual(result.errors.map(({ segments }) => segments),
      [["root", "part", "ports", "bad", "enabled"]]);
    assert.ok(result.root.part.type === "assembly");
    assert.deepEqual(Object.keys(result.root.part.ports!), ["safe"]);
  });

  test("reports active use collisions at their declarations and preserves neighboring uses", () => {
    const original = row({ body: post({ fixed: { width: 1, height: 2 } }) });
    assert.ok(original.part.type === "assembly");
    const assembly = original.part;
    const root: IAutoMoviePartUse = {
      part: {
        ...assembly,
        variants: [
          { when: [], uses: { body: refer("other"), extra: refer("side") } },
          { when: [], uses: { body: refer("third") } },
        ],
      },
    };
    const bound = bindPartTree("stand", root, {
      resolve: (id) => id === "side" ? post({ fixed: { width: 3, height: 2 } }) : null,
      outline: () => ({ cyclic: false, draws: false }),
    });
    assert.deepEqual(bound.errors.map(({ kind, segments }) => [kind, segments]), [
      ["conflict", ["root", "part", "variants", 0, "uses", "body"]],
      ["conflict", ["root", "part", "variants", 1, "uses", "body"]],
    ]);
    assert.ok(bound.root.part.type === "assembly");
    assert.deepEqual(Object.keys(bound.root.part.uses), ["body", "floor", "extra"]);
    assert.equal(bound.root.part.uses.body!.part.type, "leaf");
    assert.deepEqual(readPartFacts(root).references.map(({ id }) => id), ["other", "side", "third"]);
  });

  test("binds only the selected variant use and tracks changes to its referenced model", () => {
    const when = (option: string) => ({ axis: "style", option });
    const original = row({ panel: refer("plain", { when: when("plain") }) });
    assert.ok(original.part.type === "assembly");
    const part: IAutoMoviePartAssembly = {
      ...original.part,
      variants: [
        { when: when("tall"), uses: { panel: refer("tall") } },
        { when: [], uses: { panel: refer("unused", { when: when("off") }) } },
      ],
    };
    using compiler = new AutoMovieCompiler();
    for (const [style, height] of [["plain", 2], ["tall", 3], ["tall", 4], ["plain", 2]] as const) {
      const root: IAutoMoviePartUse = {
        part, draw: { family: "panels", units: {}, choices: {
          style: { value: style, options: { plain: {}, tall: {}, off: {} } },
        } },
      };
      const models = {
        stand: root,
        plain: post({ fixed: { width: 1, height: 2 } }),
        tall: post({ fixed: { width: 1, height } }),
      };
      assert.ok(compiler.parts.replace(Object.entries(models).map(([id, use]) => ({
        type: "part-model", id, root: use,
      }))).success);
      const ready = compiler.parts.prepare("stand", { ports: ["panel"], controls: [] });
      assert.ok(ready.success, JSON.stringify(!ready.success && ready.errors));
      try {
        const pose = ready.value.pose({});
        assert.ok(pose.success);
        assert.deepEqual(pose.value.ports.panel!.xyz, [1, height, 0]);
        assert.deepEqual(read(models, ["panel"]).at.panel, [1, height]);
      } finally {
        ready.value.close();
      }
    }
  });

  test("keeps grouped covers on the selected sectors without hiding absent declarations", () => {
    const floor = row({});
    assert.ok(floor.part.type === "assembly");
    const when = { axis: "kind", option: "full" };
    for (const value of ["bare", "full", "bare"]) {
      const result = bindPartTree("screen", {
        draw: { family: "screen", units: {}, choices: { kind: { value, options: { bare: {}, full: {} } } } },
        part: {
          ...floor.part,
          groups: [{
            index: "i", count: { name: "panels", value: 1, least: 1, reason: "One optional panel." },
            each: {
              uses: { "panel{i}": { ...post({ fixed: { width: 1, height: 1 } }), when } },
              covers: {
                ["__proto__"]: { parts: ["floor"] },
                optional: { parts: ["panel{i}"] },
                guarded: { parts: ["floor"], when },
                typo: { parts: ["unknown"] },
                empty: { parts: [] },
              },
              coverParts: { ["__proto__"]: ["panel{i}"] },
            },
          }],
        },
      }, { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) });
      assert.deepEqual(result.errors, []);
      const part = result.root.part;
      assert.ok(part.type === "assembly");
      assert.deepEqual(part.covers, {
        ["__proto__"]: { parts: value === "full" ? ["floor", "panel0"] : ["floor"] },
        ...(value === "full" && { optional: { parts: ["panel0"] }, guarded: { parts: ["floor"] } }),
        typo: { parts: ["unknown"] },
        empty: { parts: [] },
      });
    }
  });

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

  test("reopens overlapping seeded and unseeded branches when their shared return edge changes", () => {
    using compiler = new AutoMovieCompiler();
    const model = (id: string, root: IAutoMoviePartUse): IAutoMoviePartModel =>
      ({ type: "part-model", id, root });
    const common = [
      model("entry", refer("fork")),
      model("fork", row({ a: refer("left", { seed: 7 }), b: refer("right") })),
      model("left", refer("join")),
      model("right", refer("join")),
    ];
    const leaf = post({ bands: { width: band(1, 2), height: band(1, 2) } });
    assert.ok(compiler.parts.replace([...common, model("join", leaf)]).success);
    const original = compiler.parts.appearance("entry");
    assert.ok(original.success);
    const pin = compiler.pin();
    try {
      for (const root of [refer("fork"), refer("right"), leaf, refer("fork")]) {
        const models = [...common, model("join", root)];
        assert.ok(compiler.parts.replace(models).success);
        for (const id of ["entry", "right", "left"]) {
          using fresh = new AutoMovieCompiler({ capacity: 0 });
          assert.ok(fresh.parts.replace(models).success);
          const answer = compiler.parts.appearance(id);
          assert.deepEqual(answer, fresh.parts.appearance(id));
          assert.equal(answer.success, root === leaf);
        }
        assert.deepEqual(pin.parts.appearance("entry"), original);
      }
    } finally {
      pin.release();
    }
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

  test.each([8, 16])("keeps reference inputs for %i numbered and bracketed course occurrences", (count) => {
    const model = post({ fixed: { width: 0.3 }, laws: { height: TWICE } });
    const keys = Array.from({ length: count }, (_, i) => `bay[${i}]`);
    const shape = { type: "line", along: "z", align: "min", length: 2 } as const;
    const rail: IAutoMoviePartUse = {
      part: {
        type: "assembly",
        base: "floor",
        uses: {
          floor: { part: { type: "frame", ports: {} } },
          post: refer("post", { values: { width: 0.5 }, course: { shape, count, keys } }),
          post2: refer("post", { values: { width: 0.6 }, course: { shape, count, first: 10 } }),
        },
        joins: {},
        ports: {
          keyed: { use: "post", key: keys[count - 1]!, name: "end" },
          numbered: { use: "post2", key: String(count + 9), name: "end" },
        },
      },
    };
    const result = read({ rail, post: model }, ["keyed", "numbered"]);
    assert.deepEqual(result.refused, []);
    lies(result.at.keyed, [0.5, 1]);
    lies(result.at.numbered, [0.6, 1.2]);
    assert.equal(result.runs.filter((name) => name === "partModel.compile").length, 3);
    assert.equal(result.runs.filter((name) => name === "partModel.forms").length, 2);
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

  test("prunes choice-gated joins, sites, variants and rig clauses while preserving invalid names", () => {
    const unitBox = (sites?: IAutoMoviePartLeaf["sites"]): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        weight: { type: "measured", kg: 1 },
        color: "#808080",
        roughness: 0.5,
      },
      ports: {
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        left: { frame: { xyz: [-0.2, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        right: { frame: { xyz: [0.2, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        tip: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
      ...(sites && { sites }),
    });

    // 1. Choice-switched articulated vs fixed joins prune controls, symmetries and couplings cleanly
    //    without hiding undeclared typos or unconditional fixed-join controls.
    const slidingAssembly = (
      mode: "sliding" | "fixed",
      extraSym?: readonly { readonly from: string; readonly to: string }[],
      badFixedControl?: boolean,
    ): IAutoMoviePartModel => ({
      type: "part-model",
      id: "pair",
      root: {
        draw: { family: "pair", units: {}, choices: { travel: { value: mode, options: { sliding: {}, fixed: {} } } } },
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: unitBox() },
            leftCarriage: { part: unitBox() },
            rightCarriage: { part: unitBox() },
            leftSwivel: { part: unitBox() },
            rightSwivel: { part: unitBox() },
          },
          joins: {
            leftCarriage: {
              type: "slide",
              from: { use: "frame", name: "left" },
              to: { use: "leftCarriage", name: "base" },
              range: [0, 0.5],
              when: { axis: "travel", option: "sliding" },
            },
            rightCarriage: {
              type: "slide",
              from: { use: "frame", name: "right" },
              to: { use: "rightCarriage", name: "base" },
              range: [0, 0.5],
              when: { axis: "travel", option: "sliding" },
            },
            leftCarriageFixed: {
              type: "fixed",
              from: { use: "frame", name: "left" },
              to: { use: "leftCarriage", name: "base" },
              when: { axis: "travel", option: "fixed" },
            },
            rightCarriageFixed: {
              type: "fixed",
              from: { use: "frame", name: "right" },
              to: { use: "rightCarriage", name: "base" },
              when: { axis: "travel", option: "fixed" },
            },
            leftSwing: {
              type: "hinge",
              from: { use: "leftCarriage", name: "tip" },
              to: { use: "leftSwivel", name: "base" },
              range: [-90, 90],
            },
            rightSwing: {
              type: "hinge",
              from: { use: "rightCarriage", name: "tip" },
              to: { use: "rightSwivel", name: "base" },
              range: [-90, 90],
            },
          },
          controls: {
            leftCarriage: { joint: "leftCarriage" },
            rightCarriage: { joint: "rightCarriage" },
            leftSwing: { joint: "leftSwing" },
            rightSwing: { joint: "rightSwing" },
            ...(badFixedControl ? { wrongFixed: { joint: "leftCarriageFixed" } } : {}),
          },
          rig: {
            symmetries: [{
              id: "lr",
              map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
              parts: [
                { from: "leftSwing", to: "rightSwing" },
                { from: "leftCarriage", to: "rightCarriage" },
                ...(extraSym ?? []),
              ],
              values: [
                { coordinate: { of: "leftSwing" }, factor: -1, offset: 0 },
                { coordinate: { of: "rightSwing" }, factor: -1, offset: 0 },
              ],
            }],
          },
        },
      },
    });

    const literalFixed: IAutoMoviePartModel = {
      type: "part-model",
      id: "literal-fixed",
      root: {
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: unitBox() },
            leftCarriage: { part: unitBox() },
            rightCarriage: { part: unitBox() },
            leftSwivel: { part: unitBox() },
            rightSwivel: { part: unitBox() },
          },
          joins: {
            leftCarriageFixed: { type: "fixed", from: { use: "frame", name: "left" }, to: { use: "leftCarriage", name: "base" } },
            rightCarriageFixed: { type: "fixed", from: { use: "frame", name: "right" }, to: { use: "rightCarriage", name: "base" } },
            leftSwing: { type: "hinge", from: { use: "leftCarriage", name: "tip" }, to: { use: "leftSwivel", name: "base" }, range: [-90, 90] },
            rightSwing: { type: "hinge", from: { use: "rightCarriage", name: "tip" }, to: { use: "rightSwivel", name: "base" }, range: [-90, 90] },
          },
          controls: {
            leftSwing: { joint: "leftSwing" },
            rightSwing: { joint: "rightSwing" },
          },
          rig: {
            symmetries: [{
              id: "lr",
              map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
              parts: [{ from: "leftSwing", to: "rightSwing" }],
              values: [
                { coordinate: { of: "leftSwing" }, factor: -1, offset: 0 },
                { coordinate: { of: "rightSwing" }, factor: -1, offset: 0 },
              ],
            }],
          },
        },
      },
    };

    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.parts.replace([slidingAssembly("fixed"), literalFixed]).success);
    const fixedJoints = compiler.model.product({ target: "part-model", id: "pair" }, { type: "joints" });
    const literalJoints = compiler.model.product({ target: "part-model", id: "literal-fixed" }, { type: "joints" });
    const fixedRig = compiler.model.product({ target: "part-model", id: "pair" }, { type: "statedRig" });
    const literalRig = compiler.model.product({ target: "part-model", id: "literal-fixed" }, { type: "statedRig" });
    assert.ok(
      fixedJoints.success && literalJoints.success && fixedRig.success && literalRig.success,
      JSON.stringify({
        fixed: fixedJoints.success ? [] : fixedJoints.errors,
        literal: literalJoints.success ? [] : literalJoints.errors,
        fixedRig: fixedRig.success ? [] : fixedRig.errors,
        literalRig: literalRig.success ? [] : literalRig.errors,
      }),
    );
    assert.deepEqual(fixedJoints.value.map(({ id }) => id), literalJoints.value.map(({ id }) => id));
    assert.deepEqual(fixedRig.value?.symmetries, literalRig.value?.symmetries);
    // Warm repeat performs zero extra compiles.
    runs.length = 0;
    assert.deepEqual(compiler.model.product({ target: "part-model", id: "pair" }, { type: "joints" }), fixedJoints);
    assert.equal(runs.filter((n) => n === "partModel.compile").length, 0);

    // Edit to sliding restores all 4 joints and both symmetry pairs, then undo returns to exact fixed state.
    assert.ok(compiler.parts.update(slidingAssembly("sliding")).success);
    const slidingJoints = compiler.model.product({ target: "part-model", id: "pair" }, { type: "joints" });
    const slidingRig = compiler.model.product({ target: "part-model", id: "pair" }, { type: "statedRig" });
    assert.ok(slidingJoints.success && slidingRig.success);
    assert.equal(slidingJoints.value.length, 4);
    assert.equal(slidingRig.value?.symmetries?.[0]?.parts.length, 2);
    assert.ok(compiler.parts.update(slidingAssembly("fixed")).success);
    assert.deepEqual(compiler.model.product({ target: "part-model", id: "pair" }, { type: "joints" }), fixedJoints);

    // Negative controls: undeclared symmetry typo and unconditional fixed-join control MUST still fail.
    assert.ok(compiler.parts.update(slidingAssembly("fixed", [{ from: "leftTypo", to: "rightTypo" }])).success);
    const typoResult = compiler.model.product({ target: "part-model", id: "pair" }, { type: "statedRig" });
    assert.equal(typoResult.success, false);
    assert.ok(typoResult.errors.some((e) => e.kind === "reference"));

    assert.ok(compiler.parts.update(slidingAssembly("fixed", undefined, true)).success);
    const badCtrl = compiler.parts.prepare("pair", { ports: [], controls: ["wrongFixed"] });
    assert.equal(badCtrl.success, false);
    assert.ok(badCtrl.errors.some((e) => e.kind === "reference"));

    // 2. Choice-gated leaf site omitted before Geometry validates positive radius, and forwarded assembly site pruned.
    const gatedSiteModel = (opening: number): IAutoMoviePartModel => ({
      type: "part-model",
      id: "band",
      root: {
        draw: {
          family: "band",
          units: { opening: "m" },
          fixed: { opening },
          unseeded: "midpoint",
          choices: {
            openingState: {
              options: {
                closed: { limits: { opening: { unit: "m", minimum: 0, maximum: 0, required: true, source: "test" } } },
                open: { limits: { opening: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "test" } } },
              },
            },
          },
        },
        part: {
          type: "assembly",
          base: "body",
          uses: {
            body: {
              part: unitBox({
                outer: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
                innerLoop: {
                  frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
                  surface: { type: "round", radius: { operator: "*", left: 0.5, right: { dimension: "opening" } } },
                  when: { axis: "openingState", option: "open" },
                },
              }),
            },
          },
          joins: {},
          sites: {
            outer: { use: "body", name: "outer" },
            innerLoop: { use: "body", name: "innerLoop" },
          },
        },
      },
    });
    assert.ok(compiler.parts.replace([gatedSiteModel(0)]).success);
    const closedSites = compiler.model.product({ target: "part-model", id: "band" }, { type: "sites" });
    assert.ok(closedSites.success, JSON.stringify(closedSites.success ? [] : closedSites.errors));
    assert.deepEqual(closedSites.value.map(({ id }) => id), ["outer"]);
    assert.ok(compiler.parts.update(gatedSiteModel(0.1)).success);
    const openSites = compiler.model.product({ target: "part-model", id: "band" }, { type: "sites" });
    assert.ok(openSites.success);
    assert.deepEqual(openSites.value.map(({ id }) => id), ["innerLoop", "outer"]);

    // 3. Mutually exclusive assembly variants publish identical public site names and alternate bases,
    //    and conflicting active variants produce a deterministic conflict error.
    let inactiveReads = 0;
    const variantModel = (mode: "hanging" | "lying", duplicateActive = false): IAutoMoviePartModel => ({
      type: "part-model",
      id: "line",
      root: {
        draw: { family: "line", units: {}, choices: { mode: { value: mode, options: { hanging: {}, lying: {} } } } },
        part: {
          type: "assembly",
          base: "anchor",
          uses: {
            anchor: {
              part: unitBox({ anchor: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } }),
              when: { axis: "mode", option: "hanging" },
            },
            hangingBody: {
              part: unitBox({ line: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } }),
              when: { axis: "mode", option: "hanging" },
            },
            lyingBody: {
              part: unitBox({
                anchor: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
                line: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
              }),
              when: { axis: "mode", option: "lying" },
            },
          },
          joins: {},
          variants: [
            {
              when: { axis: "mode", option: "hanging" },
              base: "anchor",
              joins: {
                swing: {
                  type: "hinge",
                  from: { use: "anchor", name: "tip" },
                  to: { use: "hangingBody", name: "base" },
                  range: [-90, 90],
                },
              },
              sites: {
                anchor: { use: "anchor", name: "anchor" },
                line: { use: "hangingBody", name: "line" },
              },
              controls: { swing: { joint: "swing" } },
            },
            {
              when: { axis: "mode", option: duplicateActive ? "hanging" : "lying" },
              base: "lyingBody",
              sites: {
                anchor: { use: "lyingBody", name: "anchor" },
                line: { use: "lyingBody", name: "line" },
              },
              get guides() {
                if (mode === "hanging" && !duplicateActive) ++inactiveReads;
                return [];
              },
            },
          ],
        },
      },
    });
    const models: IPartModelSource = { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) };
    inactiveReads = 0;
    const directBound = bindPartTree("line", variantModel("hanging").root, models);
    assert.deepEqual(directBound.errors, []);
    // Direct bindPartTree never evaluates an inactive variant's `guides` payload.
    assert.equal(inactiveReads, 0);

    assert.ok(compiler.parts.replace([variantModel("hanging")]).success);
    const hangingSites = compiler.model.product({ target: "part-model", id: "line" }, { type: "sites" });
    const hangingJoints = compiler.model.product({ target: "part-model", id: "line" }, { type: "joints" });
    assert.ok(hangingSites.success && hangingJoints.success);
    assert.deepEqual(hangingSites.value.map(({ id }) => id), ["anchor", "line"]);
    assert.deepEqual(hangingJoints.value.map(({ id }) => id), ["swing"]);

    assert.ok(compiler.parts.update(variantModel("lying")).success);
    const lyingSites = compiler.model.product({ target: "part-model", id: "line" }, { type: "sites" });
    const lyingJoints = compiler.model.product({ target: "part-model", id: "line" }, { type: "joints" });
    assert.ok(lyingSites.success && lyingJoints.success);
    assert.deepEqual(lyingSites.value.map(({ id }) => id), ["anchor", "line"]);
    assert.deepEqual(lyingJoints.value, []);

    // Overlapping active variants report exact conflict findings rather than silently overwriting.
    assert.ok(compiler.parts.update(variantModel("hanging", true)).success);
    const conflicted = compiler.model.product({ target: "part-model", id: "line" }, { type: "sites" });
    assert.equal(conflicted.success, false);
    assert.ok(conflicted.errors.some((e) => e.kind === "conflict"));
  });

  test("propagates choice-dropped names across copies, courses, registered references, balance and dual joint/site namespaces", (): void => {
    const unitBox = (
      sites?: IAutoMoviePartLeaf["sites"],
      extraPorts?: IAutoMoviePartLeaf["ports"],
    ): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        color: "#888888",
        roughness: 0.5,
        material: "steel",
        weight: { type: "measured", kg: 1 },
      },
      ports: {
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        tip: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        ...extraPorts,
      },
      ...(sites && { sites }),
    });

    // Sub-assembly whose joint & control "swing" and site "grip" exist only when mode === "open".
    const hingedSub = (): IAutoMoviePartUse => ({
      part: {
        type: "assembly",
        base: "hub",
        uses: {
          hub: { part: unitBox() },
          arm: {
            part: unitBox({
              grip: {
                frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] },
                surface: { type: "point" },
                when: { axis: "mode", option: "open" },
              },
            }),
          },
        },
        joins: {
          swing: {
            type: "hinge",
            from: { use: "hub", name: "tip" },
            to: { use: "arm", name: "base" },
            range: [-45, 45],
            when: { axis: "mode", option: "open" },
          },
          weld: {
            type: "fixed",
            from: { use: "hub", name: "tip" },
            to: { use: "arm", name: "base" },
            when: { axis: "mode", option: "closed" },
          },
        },
        ports: { base: { use: "hub", name: "base" } },
        sites: { grip: { use: "arm", name: "grip" } },
        controls: { swing: { joint: "swing" } },
      },
    });

    const travelDraw: IAutoMovieModelDraw = {
      family: "hinged",
      units: { travel: "m" },
      choices: {
        mode: {
          options: {
            open: { bands: { travel: band(0.01, 1) } },
            closed: { figures: { travel: 0 } },
          },
        },
      },
    };

    using compiler = new AutoMovieCompiler();

    // Z4-1: Keyed copies where copy "a" keeps "swing"/"grip" and copy "b" drops them via choice.
    const copyModel = (includeTypo: boolean): IAutoMoviePartModel => ({
      type: "part-model",
      id: "paired-copies",
      root: {
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: unitBox() },
            legs: {
              draw: travelDraw,
              part: hingedSub().part,
              copies: [
                {
                  key: "a",
                  frame: { xyz: [-0.4, 0, 0], xyzw: [0, 0, 0, 1] },
                  values: { travel: 0.2 },
                },
                {
                  key: "b",
                  frame: { xyz: [0.4, 0, 0], xyzw: [0, 0, 0, 1] },
                  values: { travel: 0 },
                },
              ],
            },
          },
          joins: {},
          controls: {
            swingA: { use: "legs", key: "a", name: "swing" },
            swingB: { use: "legs", key: "b", name: "swing" },
            ...(includeTypo && { ghostB: { use: "legs", key: "b", name: "nonexistent" } }),
          },
          sites: {
            gripA: { use: "legs", key: "a", name: "grip" },
            gripB: { use: "legs", key: "b", name: "grip" },
          },
        },
      },
    });
    assert.ok(compiler.parts.replace([copyModel(false)]).success);
    const copyFreedoms = compiler.model.product({ target: "part-model", id: "paired-copies" }, { type: "freedoms" });
    const copySites = compiler.model.product({ target: "part-model", id: "paired-copies" }, { type: "sites" });
    assert.ok(copyFreedoms.success && copySites.success, JSON.stringify(copyFreedoms.success ? [] : copyFreedoms.errors));
    assert.deepEqual(Object.keys(copyFreedoms.value), ["legs[a]:swing"]);
    assert.deepEqual(copySites.value.map(({ id }) => id), ["gripA"]);
    // Invalid name on copy "b" is NOT pruned and still produces a reference error.
    assert.ok(compiler.parts.update(copyModel(true)).success);
    const copyTypo = compiler.model.product({ target: "part-model", id: "paired-copies" }, { type: "freedoms" });
    assert.equal(copyTypo.success, false);
    assert.ok(copyTypo.errors.some((e) => e.kind === "reference" && e.value === "nonexistent"));

    // Z4-2: Course-repeated child with `each: "copy"` site forwarding when site is choice-dropped vs undeclared typo.
    const courseModel = (mode: "open" | "closed", includeTypo: boolean): IAutoMoviePartModel => ({
      type: "part-model",
      id: "course-host",
      root: {
        draw: { family: "course", units: {}, choices: { mode: { value: mode, options: { open: {}, closed: {} } } } },
        part: {
          type: "assembly",
          base: "rail",
          uses: {
            rail: { part: unitBox() },
            rungs: {
              part: unitBox({
                grip: {
                  frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] },
                  surface: { type: "point" },
                  when: { axis: "mode", option: "open" },
                },
              }),
              course: {
                shape: { type: "line", along: "y", align: "min", length: 0.6 },
                count: 3,
              },
            },
          },
          joins: {},
          sites: {
            rungGrip: { use: "rungs", name: "grip", each: "copy" },
            ...(includeTypo && { rungTypo: { use: "rungs", name: "noSuchSite", each: "copy" } }),
          },
        },
      },
    });
    assert.ok(compiler.parts.replace([courseModel("open", false)]).success);
    const openCourse = compiler.model.product({ target: "part-model", id: "course-host" }, { type: "sites" });
    assert.ok(openCourse.success, JSON.stringify(openCourse.success ? [] : openCourse.errors));
    assert.equal(openCourse.value.length, 3);
    assert.ok(compiler.parts.update(courseModel("closed", false)).success);
    const closedCourse = compiler.model.product({ target: "part-model", id: "course-host" }, { type: "sites" });
    assert.ok(closedCourse.success, JSON.stringify(closedCourse.success ? [] : closedCourse.errors));
    assert.deepEqual(closedCourse.value, []);
    assert.ok(compiler.parts.update(courseModel("closed", true)).success);
    const typoCourse = compiler.model.product({ target: "part-model", id: "course-host" }, { type: "sites" });
    assert.equal(typoCourse.success, false);
    assert.ok(typoCourse.errors.some((e) => e.kind === "reference"));

    // Z4-3: Registered part-model whose choice drops control/site under caller-supplied values.
    const registeredChild: IAutoMoviePartModel = {
      type: "part-model",
      id: "registered-hinge",
      root: {
        draw: travelDraw,
        part: hingedSub().part,
      },
    };
    const refHost = (travel: number, includeTypo: boolean): IAutoMoviePartModel => ({
      type: "part-model",
      id: "ref-host",
      root: {
        part: {
          type: "assembly",
          base: "stand",
          uses: {
            stand: { part: unitBox() },
            unit: {
              part: { type: "reference", target: "part-model", id: "registered-hinge" },
              values: { travel },
            },
          },
          joins: {
            mount: { type: "fixed", from: { use: "stand", name: "tip" }, to: { use: "unit", name: "base" } },
          },
          controls: {
            swing: { use: "unit", name: "swing" },
            ...(includeTypo && { ghost: { use: "unit", name: "missingControl" } }),
          },
          sites: {
            grip: { use: "unit", name: "grip" },
          },
        },
      },
    });
    assert.ok(compiler.parts.replace([registeredChild, refHost(0.2, false)]).success);
    const refOpen = compiler.model.product({ target: "part-model", id: "ref-host" }, { type: "freedoms" });
    const refOpenSites = compiler.model.product({ target: "part-model", id: "ref-host" }, { type: "sites" });
    assert.ok(refOpen.success && refOpenSites.success);
    assert.deepEqual(Object.keys(refOpen.value), ["unit:swing"]);
    assert.deepEqual(refOpenSites.value.map(({ id }) => id), ["grip"]);

    assert.ok(compiler.parts.update(refHost(0, false)).success);
    const refClosed = compiler.model.product({ target: "part-model", id: "ref-host" }, { type: "freedoms" });
    const refClosedSites = compiler.model.product({ target: "part-model", id: "ref-host" }, { type: "sites" });
    assert.ok(refClosed.success && refClosedSites.success, JSON.stringify(refClosed.success ? [] : refClosed.errors));
    assert.deepEqual(refClosed.value, {});
    assert.deepEqual(refClosedSites.value, []);

    assert.ok(compiler.parts.update(refHost(0, true)).success);
    const refTypo = compiler.model.product({ target: "part-model", id: "ref-host" }, { type: "freedoms" });
    assert.equal(refTypo.success, false);
    assert.ok(refTypo.errors.some((e) => e.kind === "reference" && e.value === "missingControl"));

    // Z4-5: `balance.at` and `balance.against` pruning for absent uses while retaining undeclared typos.
    const balanceModel = (includeWeight: boolean, badAgainst: boolean): IAutoMoviePartModel => ({
      type: "part-model",
      id: "balanced-bar",
      root: {
        draw: {
          family: "bal",
          units: {},
          choices: { weighted: { value: includeWeight ? "yes" : "no", options: { yes: {}, no: {} } } },
        },
        part: {
          type: "assembly",
          base: "stem",
          totalKg: 4,
          uses: {
            stem: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 0.1, height: 0.4, depth: 0.1 },
                  color: "#777777",
                  roughness: 0.5,
                  material: "wood",
                  weight: { type: "allocated", share: 1 },
                },
                ports: {
                  base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                  tip: { frame: { xyz: [0, 0.4, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                },
              },
            },
            cap: {
              when: { axis: "weighted", option: "yes" },
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
                  color: "#444444",
                  roughness: 0.5,
                  material: "wood",
                  weight: { type: "allocated", share: 1 },
                },
                ports: {
                  base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                  mid: { frame: { xyz: [0, 0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                },
              },
            },
          },
          joins: {
            top: { type: "fixed", from: { use: "stem", name: "tip" }, to: { use: "cap", name: "base" } },
          },
          balance: {
            at: { use: "cap", name: "mid" },
            against: badAgainst ? ["ghostUse"] : ["cap"],
          },
        },
      },
    });
    assert.ok(compiler.parts.replace([balanceModel(false, false)]).success);
    const prunedBalance = compiler.model.product({ target: "part-model", id: "balanced-bar" }, { type: "properties" });
    assert.ok(prunedBalance.success, JSON.stringify(prunedBalance.success ? [] : prunedBalance.errors));
    // Undeclared typo in balance.against with surviving balance.at still reports reference error.
    assert.ok(compiler.parts.update(balanceModel(true, true)).success);
    const badBalance = compiler.model.product({ target: "part-model", id: "balanced-bar" }, { type: "properties" });
    assert.equal(badBalance.success, false);
    assert.ok(badBalance.errors.some((e) => e.kind === "reference"));

    // A14 dual-namespace guard: when joint "latch" is choice-dropped while site "latch" still stands,
    // landmark referencing "latch" is NOT wrongly pruned; when both drop, it IS pruned.
    const dualNamespace = (dropJoint: boolean, dropSite: boolean): IAutoMoviePartUse => ({
      draw: {
        family: "dual",
        units: {},
        choices: {
          j: { value: dropJoint ? "off" : "on", options: { on: {}, off: {} } },
          s: { value: dropSite ? "off" : "on", options: { on: {}, off: {} } },
        },
      },
      part: {
        type: "assembly",
        base: "body",
        uses: {
          body: {
            part: unitBox({
              latch: {
                frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] },
                surface: { type: "point" },
                when: { axis: "s", option: "on" },
              },
            }),
          },
          pin: { part: unitBox() },
        },
        joins: {
          latch: {
            type: "hinge",
            from: { use: "body", name: "tip" },
            to: { use: "pin", name: "base" },
            range: [-30, 30],
            when: { axis: "j", option: "on" },
          },
          weld: {
            type: "fixed",
            from: { use: "body", name: "tip" },
            to: { use: "pin", name: "base" },
            when: { axis: "j", option: "off" },
          },
        },
        sites: { latch: { use: "body", name: "latch" } },
        rig: {
          landmarks: [{
            id: "set",
            label: "Set",
            layers: [],
            points: [{
              id: "p0",
              source: [{ type: "joint", joint: "latch", offset: { x: 0, y: 0, z: 0 }, weight: 1 }],
            }],
          }],
        },
      },
    });
    const emptyModels: IPartModelSource = { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) };
    const siteSurvives = bindPartTree("dual", dualNamespace(true, false), emptyModels);
    assert.deepEqual(siteSurvives.errors, []);
    assert.ok(siteSurvives.root.part.type === "assembly");
    // Joint "latch" dropped, site "latch" alive -> landmark point MUST survive!
    assert.equal(siteSurvives.root.part.rig?.landmarks?.[0]?.points.length, 1);

    const bothDropped = bindPartTree("dual", dualNamespace(true, true), emptyModels);
    assert.deepEqual(bothDropped.errors, []);
    assert.ok(bothDropped.root.part.type === "assembly");
    // Both joint and site "latch" choice-dropped -> landmark pruned cleanly.
    assert.deepEqual(bothDropped.root.part.rig?.landmarks, []);
  });

  test("#7974 P1: export-only inactive variant omission, boundary/band propagation, rig namespace survival, guard-before-conflict and import guards", (): void => {
    const emptyModels: IPartModelSource = { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) };
    const unitBox = (): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
        color: "#808080",
        roughness: 0.5,
        weight: { type: "measured", kg: 0.5 },
      },
      ports: {
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        tip: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    });

    // 1. Export-only inactive variant (only a port or only a control, every use present) publishes omission to parent.
    const exportOnlyChild = (on: boolean): IAutoMoviePartUse => ({
      draw: {
        family: "exp",
        units: {},
        choices: { mode: { value: on ? "on" : "off", options: { on: {}, off: {} } } },
      },
      part: {
        type: "assembly",
        base: "a",
        uses: { a: { part: unitBox() }, b: { part: unitBox() } },
        joins: {
          hinge: { type: "hinge", from: { use: "a", name: "tip" }, to: { use: "b", name: "base" }, range: [-30, 30] },
        },
        variants: [{
          when: { axis: "mode", option: "on" },
          ports: { extraPort: { use: "b", name: "tip" } },
          controls: { extraCtrl: { joint: "hinge" } },
        }],
      },
    });
    const exportParent = (on: boolean): IAutoMoviePartUse => ({
      part: {
        type: "assembly",
        base: "child",
        uses: { child: exportOnlyChild(on) },
        joins: {},
        ports: { p: { use: "child", name: "extraPort" } },
        controls: { c: { use: "child", name: "extraCtrl" } },
      },
    });
    const disabledExportParent = bindPartTree("exp-parent", exportParent(false), emptyModels);
    assert.deepEqual(disabledExportParent.errors, []);
    assert.ok(disabledExportParent.root.part.type === "assembly");
    assert.deepEqual(Object.keys(disabledExportParent.root.part.ports ?? {}), []);
    assert.deepEqual(Object.keys(disabledExportParent.root.part.controls ?? {}), []);

    // 2. Gated child boundary and band propagate to parent forwarding and seams while misspelled names stay errors.
    const loftBoundary = {
      feature: "drawing",
      profile: {
        loops: [{ id: "rim", points: [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0.1, y: 0.1 }] }],
        stations: [{ at: 0, loop: "rim" }, { at: 0.2, loop: "rim" }],
      },
      loop: "rim",
      end: "last" as const,
      strip: 0.01,
      cap: "keep" as const,
      material: "mat",
      uv: "split" as const,
    };
    const bandLeaf: IAutoMoviePartLeaf = {
      ...unitBox(),
      boundaries: { rim: loftBoundary as never },
    };
    const childWithBoundaryBand = (on: boolean): IAutoMoviePartUse => ({
      draw: {
        family: "bb",
        units: {},
        choices: { feat: { value: on ? "on" : "off", options: { on: {}, off: {} } } },
      },
      part: {
        type: "assembly",
        base: "a",
        uses: { a: { part: bandLeaf }, b: { part: unitBox() } },
        joins: {
          roll: { type: "hinge", from: { use: "a", name: "tip" }, to: { use: "b", name: "base" }, range: [-180, 180] },
        },
        boundaries: {
          edge: { use: "a", name: "rim", when: { axis: "feat", option: "on" } },
        },
        bands: {
          tread: {
            at: { use: "b", name: "base" },
            axis: { joint: "roll" },
            radius: 0.1,
            width: 0.05,
            when: { axis: "feat", option: "on" },
          } as never,
        },
      },
    });
    const parentBoundaryBand = (on: boolean, includeTypo: boolean): IAutoMoviePartUse => ({
      part: {
        type: "assembly",
        base: "c1",
        uses: {
          c1: childWithBoundaryBand(on),
          c2: childWithBoundaryBand(true),
        },
        joins: {},
        boundaries: {
          forwarded: { use: "c1", name: "edge" },
          ...(includeTypo ? { typo: { use: "c1", name: "noSuchBoundary" } } : {}),
        },
        bands: {
          forwardedBand: { use: "c1", name: "tread" },
          ...(includeTypo ? { typoBand: { use: "c1", name: "noSuchBand" } } : {}),
        },
        seams: [{ a: { use: "c1", name: "edge" }, b: { use: "c2", name: "edge" }, continuity: "G0" } as never],
      },
    });
    const prunedBB = bindPartTree("bb-parent", parentBoundaryBand(false, true), emptyModels);
    assert.deepEqual(prunedBB.errors, []);
    assert.ok(prunedBB.root.part.type === "assembly");
    assert.deepEqual(Object.keys(prunedBB.root.part.boundaries ?? {}), ["typo"]);
    assert.deepEqual(Object.keys(prunedBB.root.part.bands ?? {}), ["typoBand"]);
    assert.deepEqual(prunedBB.root.part.seams, []);

    // 3. Rig references: inactive variant end pruned from carrier; surviving channel `drive` keeps coordinate symmetry when joint `drive` is dropped.
    const rigNamespaceUse: IAutoMoviePartUse = {
      draw: {
        family: "rig-ns",
        units: {},
        choices: { mode: { value: "off", options: { on: {}, off: {} } } },
      },
      part: {
        type: "assembly",
        base: "a",
        uses: { a: { part: unitBox() }, b: { part: unitBox() } },
        joins: {
          drive: {
            type: "hinge",
            from: { use: "a", name: "tip" },
            to: { use: "b", name: "base" },
            range: [-30, 30],
            when: { axis: "mode", option: "on" },
          },
          weld: {
            type: "fixed",
            from: { use: "a", name: "tip" },
            to: { use: "b", name: "base" },
            when: { axis: "mode", option: "off" },
          },
        },
        variants: [{
          when: { axis: "mode", option: "on" },
          rig: {
            ends: [{ id: "optEnd", from: "a", site: "tip" } as never],
          },
        }],
        rig: {
          channels: [{ id: "drive", unit: "deg", range: { least: -30, most: 30 }, rest: 0 }],
          carriers: [{ link: "a", ends: ["optEnd"] } as never],
          coordinates: [{ coordinate: { of: "drive" }, rest: 0 } as never],
          symmetries: [{
            id: "sym",
            plane: "yz",
            parts: [{ from: "drive", to: "drive", of: "coordinate" }],
            values: [{ coordinate: { of: "drive" }, sign: 1 }],
          } as never],
        },
      },
    };
    const boundRigNs = bindPartTree("rig-ns", rigNamespaceUse, emptyModels);
    assert.deepEqual(boundRigNs.errors, []);
    assert.ok(boundRigNs.root.part.type === "assembly");
    // Inactive variant end `optEnd` was pruned from carrier -> carrier removed.
    assert.deepEqual(boundRigNs.root.part.rig?.carriers, []);
    // Joint `drive` dropped, channel `drive` survives -> coordinate and symmetry MUST survive.
    assert.equal(boundRigNs.root.part.rig?.coordinates?.length, 1);
    assert.equal(boundRigNs.root.part.rig?.symmetries?.length, 1);

    // 4. Entry `when` guards run before variant uniqueness collisions, and keyed copy frames check only surviving joins.
    const guardOrderUse = (bothOn: boolean): IAutoMoviePartUse => ({
      draw: {
        family: "order",
        units: {},
        choices: { opt: { value: bothOn ? "both" : "v", options: { v: {}, both: {} } } },
      },
      part: {
        type: "assembly",
        base: "a",
        uses: {
          a: { part: unitBox() },
          b: {
            part: unitBox(),
            copies: [
              { key: "k0", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } },
            ],
          },
        },
        joins: {
          disabledJoin: {
            type: "fixed",
            from: { use: "a", name: "tip" },
            to: { use: "b", key: "k0", name: "base" },
            when: { axis: "opt", option: "both" },
          },
        },
        ports: {
          out: { use: "a", name: "tip", when: { axis: "opt", option: "both" } },
        },
        variants: [{
          when: { axis: "opt", option: "v" },
          ports: { out: { use: "a", name: "base" } },
        }, {
          when: { axis: "opt", option: "both" },
          ports: { out: { use: "a", name: "base" } },
        }],
      },
    });
    const noCollision = bindPartTree("order-ok", guardOrderUse(false), emptyModels);
    assert.deepEqual(noCollision.errors, []);
    assert.ok(noCollision.root.part.type === "assembly");
    assert.equal(noCollision.root.part.ports?.out?.name, "base");

    const realCollision = bindPartTree("order-err", guardOrderUse(true), emptyModels);
    assert.ok(realCollision.errors.some((e) => e.kind === "conflict" && e.segments.join(".") === "root.part.variants.1.ports.out"));
    assert.ok(realCollision.errors.some((e) => e.kind === "conflict" && e.segments.join(".") === "root.part.uses.b.copies.0.frame"));

    // 5. `IAutoMoviePartImport` `when`-gated ports/sites prune cleanly and propagate omission to parent.
    const importModel = (on: boolean): IAutoMoviePartUse => ({
      draw: {
        family: "imp",
        units: {},
        choices: { opt: { value: on ? "on" : "off", options: { on: {}, off: {} } } },
      },
      part: {
        type: "assembly",
        base: "imp",
        uses: {
          imp: {
            part: {
              type: "import",
              source: { type: "supplied-model", id: "s", source: { type: "rig", entity: { root: { id: "r", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, joints: [], bodies: [], sites: [] } } },
              ports: {
                keep: { link: "r", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                optPort: { link: "missing-link", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both", when: { axis: "opt", option: "on" } },
              },
              sites: {
                optSite: { link: "missing-link", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" }, when: { axis: "opt", option: "on" } },
              },
            },
          },
        },
        joins: {},
        ports: { fwd: { use: "imp", name: "optPort" } },
        sites: { fwdSite: { use: "imp", name: "optSite" } },
      },
    });
    const impOff = bindPartTree("imp-off", importModel(false), emptyModels);
    assert.deepEqual(impOff.errors, []);
    assert.ok(impOff.root.part.type === "assembly");
    assert.deepEqual(Object.keys(impOff.root.part.ports ?? {}), []);
    assert.deepEqual(Object.keys(impOff.root.part.sites ?? {}), []);
    const impOn = bindPartTree("imp-on", importModel(true), emptyModels);
    assert.ok(impOn.root.part.type === "assembly");
    assert.deepEqual(Object.keys(impOn.root.part.ports ?? {}), ["fwd"]);
    assert.deepEqual(Object.keys(impOn.root.part.sites ?? {}), ["fwdSite"]);
  });

  test.each([6, 12])(
    "#7974 P1: %i-deep named assembly chain binds each model once (O(N), not O(N^2)) across edits, flip and undo",
    (depth): void => {
      const makeChain = (leafOn: boolean, reversed: boolean): readonly IAutoMoviePartModel[] => {
        const models: IAutoMoviePartModel[] = [];
        // Leaf model m_{depth-1} has a conditional port.
        models.push({
          type: "part-model",
          id: `chain-${depth - 1}`,
          root: {
            draw: {
              family: "leaf",
              units: {},
              choices: { opt: { value: leafOn ? "on" : "off", options: { on: {}, off: {} } } },
            },
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
                color: "#808080",
                roughness: 0.5,
                weight: { type: "measured", kg: 0.5 },
              },
              ports: {
                base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                optPort: { frame: { xyz: [0, 0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both", when: { axis: "opt", option: "on" } },
              },
            },
          },
        });
        for (let i: number = depth - 2; i >= 0; --i) {
          models.push({
            type: "part-model",
            id: `chain-${i}`,
            root: {
              part: {
                type: "assembly",
                base: "next",
                uses: { next: { part: { type: "reference", target: "part-model", id: `chain-${i + 1}` } } },
                joins: {},
                ports: {
                  base: { use: "next", name: "base" },
                  optPort: { use: "next", name: "optPort" },
                },
              },
            },
          });
        }
        return reversed ? [...models].reverse() : models;
      };

      const bindRuns: string[] = [];
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute" && name === "partModel.bind") bindRuns.push(name);
        },
      });
      const initial = makeChain(false, false);
      assert.ok(compiler.parts.replace(initial).success);
      const cold = compiler.model.product({ target: "part-model", id: "chain-0" }, { type: "scene" });
      assert.ok(cold.success, JSON.stringify(cold.success ? null : cold.errors));
      // Exact linear O(N) binding count: each of the N models binds ONCE (quadratic chain would be N*(N+1)/2).
      assert.equal(bindRuns.length, depth);

      // Warm repeat executes zero binds.
      assert.deepEqual(compiler.model.product({ target: "part-model", id: "chain-0" }, { type: "scene" }), cold);
      assert.equal(bindRuns.length, depth);

      // Fresh compiler parity & declaration reorder parity.
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.parts.replace(makeChain(false, true)).success);
      assert.deepEqual(cold, fresh.model.product({ target: "part-model", id: "chain-0" }, { type: "scene" }));

      // Flip leaf choice on -> matches fresh compiler, then undo back to false -> exact initial parity.
      const flipped = makeChain(true, false);
      assert.ok(compiler.parts.replace(flipped).success);
      const afterFlip = compiler.model.product({ target: "part-model", id: "chain-0" }, { type: "scene" });
      assert.ok(afterFlip.success);
      using freshFlipped = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(freshFlipped.parts.replace(flipped).success);
      assert.deepEqual(afterFlip, freshFlipped.model.product({ target: "part-model", id: "chain-0" }, { type: "scene" }));

      assert.ok(compiler.parts.replace(initial).success);
      assert.deepEqual(compiler.model.product({ target: "part-model", id: "chain-0" }, { type: "scene" }), cold);
    },
  );

  test("dropped multi-name exports preserve lexical order regardless of source declaration order", (): void => {
    const makeOrderedLeaf = (names: readonly string[]): IAutoMoviePartModel => ({
      type: "part-model",
      id: "multi-leaf",
      root: {
        draw: {
          family: "leaf",
          units: {},
          choices: { opt: { value: "off", options: { on: {}, off: {} } } },
        },
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
            color: "#808080",
            roughness: 0.5,
            weight: { type: "measured", kg: 1 },
          },
          ports: Object.fromEntries([
            ["base", { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" }],
            ...names.map((name) => [
              name,
              { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both", when: { axis: "opt", option: "on" } },
            ]),
          ]),
          sites: Object.fromEntries(
            names.map((name) => [
              `${name}Site`,
              { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" }, when: { axis: "opt", option: "on" } },
            ]),
          ),
        },
      },
    });
    const parent: IAutoMoviePartModel = {
      type: "part-model",
      id: "multi-parent",
      root: {
        part: {
          type: "assembly",
          base: "child",
          uses: { child: { part: { type: "reference", target: "part-model", id: "multi-leaf" } } },
          joins: {},
          ports: {
            base: { use: "child", name: "base" },
            zPort: { use: "child", name: "zPort" },
            aPort: { use: "child", name: "aPort" },
            mPort: { use: "child", name: "mPort" },
          },
          sites: {
            zPortSite: { use: "child", name: "zPortSite" },
            aPortSite: { use: "child", name: "aPortSite" },
            mPortSite: { use: "child", name: "mPortSite" },
          },
        },
      },
    };
    const emptyModels: IPartModelSource = { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) };
    const reversedLeaf = makeOrderedLeaf(["zPort", "mPort", "aPort"]);
    const sortedLeaf = makeOrderedLeaf(["aPort", "mPort", "zPort"]);
    const boundReversed = bindPartTree("multi-leaf", reversedLeaf.root, emptyModels);
    const boundSorted = bindPartTree("multi-leaf", sortedLeaf.root, emptyModels);
    assert.deepEqual(boundReversed.dropped?.ports, ["aPort", "mPort", "zPort"]);
    assert.deepEqual(boundReversed.dropped?.sites, ["aPortSite", "mPortSite", "zPortSite"]);
    assert.deepEqual(boundReversed.dropped, boundSorted.dropped);

    using c1 = new AutoMovieCompiler({ capacity: 0 });
    using c2 = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(c1.parts.replace([reversedLeaf, parent]).success);
    assert.ok(c2.parts.replace([sortedLeaf, parent]).success);
    const r1 = c1.model.product({ target: "part-model", id: "multi-parent" }, { type: "scene" });
    const r2 = c2.model.product({ target: "part-model", id: "multi-parent" }, { type: "scene" });
    assert.ok(r1.success && r2.success);
    assert.deepEqual(r1, r2);
  });

  test("forwards a control that only an active variant states", (): void => {
    const unitLeaf = (
      ports: Readonly<Record<string, IAutoMoviePartLeaf["ports"][string]>>,
      extra?: Partial<Pick<IAutoMoviePartLeaf, "sites" | "boundaries">>,
    ): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        weight: { type: "measured", kg: 1 },
        color: "#808080",
        roughness: 0.5,
      },
      ports,
      ...extra,
    });
    const pt = (x: number, y: number = 0, z: number = 0) => ({
      frame: { xyz: [x, y, z] as const, xyzw: [0, 0, 0, 1] as const },
      accepts: "both" as const,
    });
    const sitePt = (x: number, y: number = 0, z: number = 0, when?: { readonly axis: string; readonly option: string }) => ({
      frame: { xyz: [x, y, z] as const, xyzw: [0, 0, 0, 1] as const },
      surface: { type: "point" as const },
      ...(when ? { when } : {}),
    });

    // 1. Table 1: control declared ONLY inside a variant (never in base), forwarded through parent,
    //    plus variant-only control referenced in own rig.landmarks (with joint staying alive),
    //    plus never-declared control control case.
    const makeTrapdoor = (mode: "hinged" | "fixed"): IAutoMoviePartModel => ({
      type: "part-model",
      id: "trapdoor",
      root: {
        draw: {
          family: "trapdoor",
          units: {},
          choices: { kind: { value: mode, options: { hinged: {}, fixed: {} } } },
        },
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: unitLeaf({ origin: pt(0), pivot: pt(0.5, 0, 0) }) },
            leaf: { part: unitLeaf({ hinge: pt(0), tip: pt(0.5, 0, 0) }) },
          },
          joins: {},
          ports: {
            origin: { use: "frame", name: "origin" },
            end: { use: "leaf", name: "tip" },
          },
          variants: [
            {
              when: { axis: "kind", option: "fixed" },
              joins: {
                hinge: { type: "fixed", from: { use: "frame", name: "pivot" }, to: { use: "leaf", name: "hinge" } },
              },
            },
            {
              when: { axis: "kind", option: "hinged" },
              joins: {
                hinge: {
                  type: "hinge",
                  from: { use: "frame", name: "pivot" },
                  to: { use: "leaf", name: "hinge" },
                  range: [0, 90],
                },
              },
              controls: {
                open: { joint: "hinge" },
              },
            },
          ],
        },
      },
    });
    const wrapper = (controlName: string = "open"): IAutoMoviePartModel => ({
      type: "part-model",
      id: "hatch-frame",
      root: {
        part: {
          type: "assembly",
          base: "door",
          uses: { door: { part: { type: "reference", target: "part-model", id: "trapdoor" } } },
          joins: {},
          ports: {
            origin: { use: "door", name: "origin" },
            end: { use: "door", name: "end" },
          },
          controls: {
            open: { use: "door", name: controlName },
          },
        },
      },
    });

    // Active variant: variant-only control `open` is reachable outside and moves `end`.
    using c1 = new AutoMovieCompiler();
    assert.ok(c1.parts.replace([makeTrapdoor("hinged"), wrapper()]).success);
    const activePrep = c1.parts.prepare("hatch-frame", { ports: ["end"], controls: ["open"] });
    assert.ok(activePrep.success, JSON.stringify(activePrep.success ? null : activePrep.errors));
    const atRest = activePrep.value.pose({ open: 0 });
    const atOpen = activePrep.value.pose({ open: 90 });
    activePrep.value.close();
    assert.ok(atRest.success && atOpen.success);
    assert.ok(Math.abs(atRest.value.ports["end"]!.xyz[0] - 1) < 1e-6);
    assert.ok(Math.abs(atOpen.value.ports["end"]!.xyz[0] - 0.5) < 1e-6);
    assert.ok(Math.abs(atOpen.value.ports["end"]!.xyz[2] - (-0.5)) < 1e-6);

    // Inactive variant: variant-only control `open` is gone without a finding.
    assert.ok(c1.parts.replace([makeTrapdoor("fixed"), wrapper()]).success);
    const inactivePrep = c1.parts.prepare("hatch-frame", { ports: ["end"], controls: [] });
    assert.ok(inactivePrep.success, JSON.stringify(inactivePrep.success ? null : inactivePrep.errors));
    inactivePrep.value.close();
    const inactiveAskOpen = c1.parts.prepare("hatch-frame", { ports: ["end"], controls: ["open"] });
    assert.equal(inactiveAskOpen.success, false);

    // Variant-only control with an always-alive joint referenced in own `rig.landmarks`:
    // when variant is inactive, `droppedExportControls` alone must trigger pruning so no error leaks.
    const controlOnlyVariant: IAutoMoviePartModel = {
      type: "part-model",
      id: "control-only-variant",
      root: {
        draw: {
          family: "ctrl-only",
          units: {},
          choices: { expose: { value: "no", options: { yes: {}, no: {} } } },
        },
        part: {
          type: "assembly",
          base: "body",
          uses: {
            body: { part: unitLeaf({ base: pt(0), pivot: pt(0.2) }) },
            arm: { part: unitLeaf({ hub: pt(0), tip: pt(0.2) }) },
          },
          joins: {
            swing: {
              type: "hinge",
              from: { use: "body", name: "pivot" },
              to: { use: "arm", name: "hub" },
              range: [0, 90],
            },
          },
          ports: { tip: { use: "arm", name: "tip" } },
          variants: [
            {
              when: { axis: "expose", option: "yes" },
              controls: { drive: { joint: "swing" } },
            },
          ],
          rig: {
            landmarks: [
              {
                id: "drive-mark",
                label: "Drive",
                layers: [],
                points: [{ id: "p0", source: [{ type: "joint", joint: "drive", offset: { x: 0, y: 0, z: 0 }, weight: 1 }] }],
              },
            ],
          },
        },
      },
    };
    const emptyModels: IPartModelSource = { resolve: () => null, outline: () => ({ cyclic: false, draws: false }) };
    const boundCtrlOnly = bindPartTree("control-only-variant", controlOnlyVariant.root, emptyModels);
    assert.deepEqual(boundCtrlOnly.errors, []);
    assert.ok(boundCtrlOnly.root.part.type === "assembly");
    assert.deepEqual((boundCtrlOnly.root.part.rig as { landmarks?: readonly unknown[] } | undefined)?.landmarks ?? [], []);

    // Control that was NEVER declared must still be reported as a reference error.
    assert.ok(c1.parts.replace([makeTrapdoor("fixed"), wrapper("neverDeclared")]).success);
    const undeclared = c1.parts.prepare("hatch-frame", { ports: ["end"], controls: [] });
    assert.equal(undeclared.success, false);
    assert.ok(undeclared.errors.some((e) => e.reason.includes("neverDeclared") || e.value === "neverDeclared"));

    // 2. Regression row 1: seam of two sheets where a size removes one edge -> seam drops without finding;
    //    seam naming an edge nobody declared -> reported.
    const loftBoundary = {
      feature: "drawing",
      profile: {
        loops: [{ id: "rim", points: [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0.1, y: 0.1 }] }],
        stations: [{ at: 0, loop: "rim" }, { at: 0.2, loop: "rim" }],
      },
      loop: "rim",
      end: "last" as const,
      strip: 0.01,
      cap: "keep" as const,
      material: "mat",
      uv: "split" as const,
    };
    const makeSheetEdgeModel = (keepEdge: boolean, seamEdgeName: string): IAutoMoviePartUse => ({
      draw: {
        family: "seam-test",
        units: {},
        choices: { trim: { value: keepEdge ? "full" : "cut", options: { full: {}, cut: {} } } },
      },
      part: {
        type: "assembly",
        base: "a",
        uses: {
          a: {
            part: unitLeaf(
              { base: pt(0) },
              {
                boundaries: { right: loftBoundary as never },
              },
            ),
          },
          b: {
            part: {
              type: "assembly",
              base: "panel",
              uses: {
                panel: {
                  part: unitLeaf(
                    { base: pt(0) },
                    {
                      boundaries: { left: loftBoundary as never },
                    },
                  ),
                },
              },
              joins: {},
              ports: { base: { use: "panel", name: "base" } },
              boundaries: {
                left: { use: "panel", name: "left", when: { axis: "trim", option: "full" } },
              },
            },
          },
        },
        joins: { j: { type: "fixed", from: { use: "a", name: "base" }, to: { use: "b", name: "base" } } },
        seams: [{ a: { use: "a", name: "right" }, b: { use: "b", name: seamEdgeName }, continuity: "G0" } as never],
      },
    });
    const boundDroppedSeam = bindPartTree("seam-drop", makeSheetEdgeModel(false, "left"), emptyModels);
    assert.deepEqual(boundDroppedSeam.errors, []);
    assert.ok(boundDroppedSeam.root.part.type === "assembly");
    assert.deepEqual(boundDroppedSeam.root.part.seams ?? [], []);
    const boundBadSeam = bindPartTree("seam-bad", makeSheetEdgeModel(false, "phantomEdge"), emptyModels);
    assert.ok(boundBadSeam.root.part.type === "assembly");
    assert.equal(boundBadSeam.root.part.seams?.length, 1);

    // 3. Regression row 2: copies of which some lose a joint and others keep it -> each copy forwards its own names.
    const keyedJointCopies: IAutoMoviePartUse = {
      part: {
        type: "assembly",
        base: "floor",
        uses: {
          floor: { part: { type: "frame", ports: { foot: pt(0) } } },
          doors: {
            draw: {
              family: "door",
              units: { travel: "m" },
              choices: {
                kind: {
                  options: {
                    hinged: { bands: { travel: band(0.01, 2) } },
                    fixed: { figures: { travel: 0 } },
                  },
                },
              },
            },
            copies: [
              { key: "left", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, values: { travel: 1 } },
              { key: "right", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] }, values: { travel: 0 } },
            ],
            part: {
              type: "assembly",
              base: "frame",
              uses: {
                frame: { part: unitLeaf({ origin: pt(0), pivot: pt(0.5, 0, 0) }) },
                leaf: { part: unitLeaf({ hinge: pt(0), tip: pt(0.5, 0, 0) }) },
              },
              joins: {
                hinge: {
                  type: "hinge",
                  from: { use: "frame", name: "pivot" },
                  to: { use: "leaf", name: "hinge" },
                  range: [0, 90],
                  when: { axis: "kind", option: "hinged" },
                },
                weld: {
                  type: "fixed",
                  from: { use: "frame", name: "pivot" },
                  to: { use: "leaf", name: "hinge" },
                  when: { axis: "kind", option: "fixed" },
                },
              },
              ports: {
                origin: { use: "frame", name: "origin" },
                end: { use: "leaf", name: "tip" },
              },
              controls: {
                open: { joint: "hinge" },
              },
            },
          },
        },
        joins: {},
        ports: {
          leftEnd: { use: "doors", key: "left", name: "end" },
          rightEnd: { use: "doors", key: "right", name: "end" },
        },
        controls: {
          leftOpen: { use: "doors", key: "left", name: "open" },
          rightOpen: { use: "doors", key: "right", name: "open" },
        },
      },
    };
    const boundCopies = bindPartTree("two-doors", keyedJointCopies, emptyModels);
    assert.deepEqual(boundCopies.errors, []);
    assert.ok(boundCopies.root.part.type === "assembly");
    assert.deepEqual(Object.keys(boundCopies.root.part.controls ?? {}), ["leftOpen"]);

    // 4. Regression row 3: a course and a reference to a registered part that lost a site -> site is gone for user too.
    const siteHolder = (hasSite: boolean): IAutoMoviePartModel => ({
      type: "part-model",
      id: "site-holder",
      root: {
        draw: {
          family: "site-holder",
          units: {},
          choices: { cap: { value: hasSite ? "on" : "off", options: { on: {}, off: {} } } },
        },
        part: unitLeaf(
          { base: pt(0) },
          { sites: { mount: sitePt(0, 0.1, 0, { axis: "cap", option: "on" }) } },
        ),
      },
    });
    const courseUser: IAutoMoviePartModel = {
      type: "part-model",
      id: "course-user",
      root: {
        part: {
          type: "assembly",
          base: "rail",
          uses: {
            rail: { part: { type: "frame", ports: { base: pt(0) } } },
            posts: {
              part: { type: "reference", target: "part-model", id: "site-holder" },
              course: {
                shape: { type: "line", along: "y", align: "min", length: 0.6 },
                count: 2,
              },
            },
          },
          joins: {},
          sites: {
            topMount: { use: "posts", each: "copy", name: "mount" },
          },
        },
      },
    };
    assert.ok(c1.parts.replace([siteHolder(false), courseUser]).success);
    const courseRes = c1.model.product({ target: "part-model", id: "course-user" }, { type: "sites" });
    assert.ok(courseRes.success, JSON.stringify(courseRes.success ? null : courseRes.errors));
    assert.deepEqual(courseRes.value, []);

    // 5. Regression row 4: `when` on a reference -> the use and what names it come and go together.
    const makeConditionalRef = (present: boolean): IAutoMoviePartModel => ({
      type: "part-model",
      id: "cond-ref",
      root: {
        draw: {
          family: "cond-ref",
          units: {},
          choices: { opt: { value: present ? "yes" : "no", options: { yes: {}, no: {} } } },
        },
        part: {
          type: "assembly",
          base: "base",
          uses: {
            base: { part: unitLeaf({ origin: pt(0) }) },
            extra: {
              part: { type: "reference", target: "part-model", id: "trapdoor" },
              when: { axis: "opt", option: "yes" },
            },
          },
          joins: {
            attach: { type: "fixed", from: { use: "base", name: "origin" }, to: { use: "extra", name: "origin" } },
          },
          ports: {
            base: { use: "base", name: "origin" },
            extraEnd: { use: "extra", name: "end" },
          },
        },
      },
    });
    assert.ok(c1.parts.replace([makeTrapdoor("fixed"), makeConditionalRef(false)]).success);
    const refGone = c1.parts.prepare("cond-ref", { ports: ["base"], controls: [] });
    assert.ok(refGone.success, JSON.stringify(refGone.success ? null : refGone.errors));
    refGone.value.close();
    assert.ok(c1.parts.replace([makeTrapdoor("fixed"), makeConditionalRef(true)]).success);
    const refBack = c1.parts.prepare("cond-ref", { ports: ["base", "extraEnd"], controls: [] });
    assert.ok(refBack.success, JSON.stringify(refBack.success ? null : refBack.errors));
    refBack.value.close();

    // 6. Regression row 5: two active variants stating different `balance` -> one conflict finding with both.
    const conflictingBalances: IAutoMoviePartUse = {
      draw: { family: "bal", units: {}, choices: { mode: { value: "both", options: { both: {} } } } },
      part: {
        type: "assembly",
        base: "a",
        uses: {
          a: { part: unitLeaf({ origin: pt(0) }) },
          b: { part: unitLeaf({ origin: pt(0) }) },
        },
        joins: { j: { type: "fixed", from: { use: "a", name: "origin" }, to: { use: "b", name: "origin" } } },
        variants: [
          { when: { axis: "mode", option: "both" }, balance: { at: { use: "a", name: "origin" }, against: ["b"] } },
          { when: { axis: "mode", option: "both" }, balance: { at: { use: "b", name: "origin" }, against: ["a"] } },
        ],
      },
    };
    const boundBalConflict = bindPartTree("bal-conflict", conflictingBalances, emptyModels);
    assert.equal(boundBalConflict.errors.length, 1);
    assert.equal(boundBalConflict.errors[0]!.kind, "conflict");
    assert.deepEqual(boundBalConflict.errors[0]!.segments, ["root", "part", "variants", 1, "balance"]);

    // 7. Regression row 6: balance whose `at` or whose `against` names an absent use -> balance goes in either case.
    const makeAbsentBalance = (dropWhich: "at" | "against"): IAutoMoviePartUse => ({
      draw: { family: "bal-drop", units: {}, choices: { opt: { value: "off", options: { on: {}, off: {} } } } },
      part: {
        type: "assembly",
        base: "root",
        uses: {
          root: { part: unitLeaf({ origin: pt(0) }) },
          fulcrum: {
            part: unitLeaf({ origin: pt(0) }),
            ...(dropWhich === "at" ? { when: { axis: "opt", option: "on" } } : {}),
          },
          load: {
            part: unitLeaf({ origin: pt(0) }),
            ...(dropWhich === "against" ? { when: { axis: "opt", option: "on" } } : {}),
          },
        },
        joins: {
          j1: { type: "fixed", from: { use: "root", name: "origin" }, to: { use: "fulcrum", name: "origin" } },
          j2: { type: "fixed", from: { use: "root", name: "origin" }, to: { use: "load", name: "origin" } },
        },
        balance: { at: { use: "fulcrum", name: "origin" }, against: ["load"] },
      },
    });
    for (const which of ["at", "against"] as const) {
      const boundBalDrop = bindPartTree(`bal-${which}`, makeAbsentBalance(which), emptyModels);
      assert.deepEqual(boundBalDrop.errors, []);
      assert.ok(boundBalDrop.root.part.type === "assembly");
      assert.equal(boundBalDrop.root.part.balance, undefined);
    }

    // 8. Regression row 7: size/choice changed there and back -> products & ordered findings match a fresh session.
    const hingedDecl = makeTrapdoor("hinged");
    const fixedDecl = makeTrapdoor("fixed");
    const wrapDecl = wrapper();
    assert.ok(c1.parts.replace([hingedDecl, wrapDecl]).success);
    const before = c1.model.product({ target: "part-model", id: "hatch-frame" }, { type: "scene" });
    assert.ok(c1.parts.replace([fixedDecl, wrapDecl]).success);
    const during = c1.model.product({ target: "part-model", id: "hatch-frame" }, { type: "scene" });
    assert.ok(c1.parts.replace([hingedDecl, wrapDecl]).success);
    const afterBack = c1.model.product({ target: "part-model", id: "hatch-frame" }, { type: "scene" });
    using freshHinged = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(freshHinged.parts.replace([hingedDecl, wrapDecl]).success);
    const oracleHinged = freshHinged.model.product({ target: "part-model", id: "hatch-frame" }, { type: "scene" });
    using freshFixed = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(freshFixed.parts.replace([fixedDecl, wrapDecl]).success);
    const oracleFixed = freshFixed.model.product({ target: "part-model", id: "hatch-frame" }, { type: "scene" });
    assert.deepEqual(before, oracleHinged);
    assert.deepEqual(during, oracleFixed);
    assert.deepEqual(afterBack, before);

    // 9. Work proof: 8 and 16 uses with one set of sizes decide the shared referenced part ONCE.
    for (const count of [8, 16]) {
      const bindIds: string[] = [];
      using workCompiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute" && name === "partModel.bind") bindIds.push(name);
        },
      });
      const sharedDoor = makeTrapdoor("hinged");
      const useEntries: Record<string, IAutoMoviePartUse> = {
        floor: { part: { type: "frame", ports: { foot: pt(0) } } },
      };
      const joins: Record<string, { readonly type: "fixed"; readonly from: { readonly use: string; readonly name: string }; readonly to: { readonly use: string; readonly name: string } }> = {};
      for (let i: number = 0; i < count; ++i) {
        const name: string = `d${i}`;
        useEntries[name] = { part: { type: "reference", target: "part-model", id: "trapdoor" } };
        joins[name] = { type: "fixed", from: { use: "floor", name: "foot" }, to: { use: name, name: "origin" } };
      }
      const wall: IAutoMoviePartModel = {
        type: "part-model",
        id: `wall-${count}`,
        root: {
          part: {
            type: "assembly",
            base: "floor",
            uses: useEntries,
            joins,
            ports: { first: { use: "d0", name: "end" } },
          },
        },
      };
      assert.ok(workCompiler.parts.replace([sharedDoor, wall]).success);
      const res = workCompiler.model.product({ target: "part-model", id: `wall-${count}` }, { type: "scene" });
      assert.ok(res.success, JSON.stringify(res.success ? null : res.errors));
      // Exactly 2 binds total: 1 for `wall-N` and 1 for the shared `trapdoor` across all N uses!
      assert.equal(bindIds.length, 2, `Expected 2 binds for N=${count}, got ${bindIds.length}`);
    }
  });

  test("selects a named choice of a registered part", (): void => {
    const pt = (x: number, y: number = 0) => ({ frame: { xyz: [x, y, 0] as const, xyzw: [0, 0, 0, 1] as const }, accepts: "both" as const });
    const boxPart = (width: number, height: number, depth: number): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: { type: "box", width, height, depth },
        weight: { type: "measured", kg: 1 },
        color: "#808080",
        roughness: 0.5,
      },
      ports: { foot: pt(0, 0), top: pt(0, height) },
    });

    // 1. One registered chair with `style` choice (`arms` | `armless`) + independent seeded `seatHeight` band.
    const chair: IAutoMoviePartModel = {
      type: "part-model",
      id: "chair",
      root: {
        draw: {
          family: "chair",
          units: { seatHeight: "m", armWidth: "m" },
          unseeded: "midpoint",
          bands: { seatHeight: band(0.42, 0.48) },
          choices: {
            style: {
              options: {
                arms: {
                  bands: { armWidth: band(0.05, 0.08) },
                  limits: { seatHeight: { minimum: 0.4, maximum: 0.5, unit: "m", source } },
                },
                armless: {
                  figures: { armWidth: 0 },
                },
              },
            },
          },
        },
        part: {
          type: "assembly",
          base: "seat",
          uses: {
            seat: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 0.45, height: { dimension: "seatHeight" }, depth: 0.45 },
                  weight: { type: "measured", kg: 3 },
                  color: "#775533",
                  roughness: 0.6,
                },
                ports: {
                  foot: pt(0, 0),
                  top: { frame: { xyz: [0, { dimension: "seatHeight" }, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                },
              },
            },
            armrest: {
              when: { axis: "style", option: "arms" },
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: { dimension: "armWidth" }, height: 0.2, depth: 0.4 },
                  weight: { type: "measured", kg: 0.8 },
                  color: "#775533",
                  roughness: 0.6,
                },
                ports: { foot: pt(0, 0), top: pt(0, 0.2) },
              },
            },
          },
          joins: {
            mountArm: {
              type: "fixed",
              from: { use: "seat", name: "top" },
              to: { use: "armrest", name: "foot" },
              when: { axis: "style", option: "arms" },
            },
          },
          ports: {
            foot: { use: "seat", name: "foot" },
            top: { use: "seat", name: "top" },
            armTop: { use: "armrest", name: "top", when: { axis: "style", option: "arms" } },
          },
        },
      },
    };

    // 2. Second use: one registered door opening left on floor 1 and right on floor 2.
    const door: IAutoMoviePartModel = {
      type: "part-model",
      id: "door",
      root: {
        draw: {
          family: "door",
          units: { swingSign: "" },
          unseeded: "midpoint",
          choices: {
            hand: {
              options: {
                left: { figures: { swingSign: -1 } },
                right: { figures: { swingSign: 1 } },
              },
            },
          },
        },
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: boxPart(0.9, 2.1, 0.1) },
            leaf: { part: boxPart(0.8, 2.0, 0.04) },
          },
          joins: {
            hingeLeft: {
              type: "hinge",
              from: { use: "frame", name: "foot" },
              to: { use: "leaf", name: "foot" },
              range: [-90, 0],
              when: { axis: "hand", option: "left" },
            },
            hingeRight: {
              type: "hinge",
              from: { use: "frame", name: "foot" },
              to: { use: "leaf", name: "foot" },
              range: [0, 90],
              when: { axis: "hand", option: "right" },
            },
          },
          ports: { foot: { use: "frame", name: "foot" } },
          controls: {
            open: { joint: "hingeLeft", when: { axis: "hand", option: "left" } },
            openRight: { joint: "hingeRight", when: { axis: "hand", option: "right" } },
          },
        },
      },
    };

    const twoChairs: IAutoMoviePartModel = {
      type: "part-model",
      id: "pair-of-chairs",
      root: {
        part: {
          type: "assembly",
          base: "floor",
          uses: {
            floor: { part: { type: "frame", ports: { a: pt(-1), b: pt(1) } } },
            withArms: { part: { type: "reference", target: "part-model", id: "chair" }, choices: { style: "arms" } },
            withoutArms: { part: { type: "reference", target: "part-model", id: "chair" }, choices: { style: "armless" } },
          },
          joins: {
            placeA: { type: "fixed", from: { use: "floor", name: "a" }, to: { use: "withArms", name: "foot" } },
            placeB: { type: "fixed", from: { use: "floor", name: "b" }, to: { use: "withoutArms", name: "foot" } },
          },
          ports: {
            armTop: { use: "withArms", name: "armTop" },
            bTop: { use: "withoutArms", name: "top" },
          },
        },
      },
    };

    const twoDoors: IAutoMoviePartModel = {
      type: "part-model",
      id: "two-floors",
      root: {
        part: {
          type: "assembly",
          base: "core",
          uses: {
            core: { part: { type: "frame", ports: { f1: pt(0, 0), f2: pt(0, 3) } } },
            floor1: { part: { type: "reference", target: "part-model", id: "door" }, choices: { hand: "left" } },
            floor2: { part: { type: "reference", target: "part-model", id: "door" }, choices: { hand: "right" } },
          },
          joins: {
            j1: { type: "fixed", from: { use: "core", name: "f1" }, to: { use: "floor1", name: "foot" } },
            j2: { type: "fixed", from: { use: "core", name: "f2" }, to: { use: "floor2", name: "foot" } },
          },
          ports: {},
          controls: {
            door1: { use: "floor1", name: "open" },
            door2: { use: "floor2", name: "openRight" },
          },
        },
      },
    };

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([chair, door, twoChairs, twoDoors]).success);

    // Two uses of one chair give two choices from one definition (`withArms` has armrest mesh, `withoutArms` does not).
    const pairScene = compiler.model.product({ target: "part-model", id: "pair-of-chairs" }, { type: "scene" });
    assert.ok(pairScene.success, JSON.stringify(pairScene.success ? null : pairScene.errors));
    const partIds = pairScene.value.parts.map((p) => p.id);
    assert.ok(partIds.some((id) => id.includes("withArms") && id.includes("armrest")), JSON.stringify(partIds));
    assert.ok(!partIds.some((id) => id.includes("withoutArms") && id.includes("armrest")), JSON.stringify(partIds));

    // Two doors on two floors open left vs right from one door definition.
    const doorsJoints = compiler.model.product({ target: "part-model", id: "two-floors" }, { type: "joints" });
    assert.ok(doorsJoints.success, JSON.stringify(doorsJoints.success ? null : doorsJoints.errors));
    const j1 = doorsJoints.value.find((j) => j.id === "floor1:hingeLeft");
    const j2 = doorsJoints.value.find((j) => j.id === "floor2:hingeRight");
    assert.ok(j1 && j2, JSON.stringify(doorsJoints.value));
    assert.deepEqual(j1.axes[0]!.range, [-90, 0]);
    assert.deepEqual(j2.axes[0]!.range, [0, 90]);

    // 3. Explicit option wins ahead of a seeded draw while leaving unrelated seeded dimension (`seatHeight`) unchanged.
    const seededBaseline: IAutoMoviePartModel = {
      type: "part-model",
      id: "seeded-baseline",
      root: { part: { type: "reference", target: "part-model", id: "chair" }, seed: 42 },
    };
    const seededArms: IAutoMoviePartModel = {
      type: "part-model",
      id: "seeded-arms",
      root: { part: { type: "reference", target: "part-model", id: "chair" }, seed: 42, choices: { style: "arms" } },
    };
    const seededArmless: IAutoMoviePartModel = {
      type: "part-model",
      id: "seeded-armless",
      root: { part: { type: "reference", target: "part-model", id: "chair" }, seed: 42, choices: { style: "armless" } },
    };
    assert.ok(compiler.add(seededBaseline).success && compiler.add(seededArms).success && compiler.add(seededArmless).success);
    const prepBase = compiler.parts.prepare("seeded-baseline", { ports: ["top"], controls: [] });
    const prepArms = compiler.parts.prepare("seeded-arms", { ports: ["top", "armTop"], controls: [] });
    const prepArmless = compiler.parts.prepare("seeded-armless", { ports: ["top"], controls: [] });
    assert.ok(prepBase.success && prepArms.success && prepArmless.success);
    const yBase = prepBase.value.pose({}).value!.ports["top"]!.xyz[1];
    const yArms = prepArms.value.pose({}).value!.ports["top"]!.xyz[1];
    const yArmless = prepArmless.value.pose({}).value!.ports["top"]!.xyz[1];
    assert.equal(yArms, yBase, "Explicit choice must not alter unrelated seeded seatHeight draw");
    assert.equal(yArmless, yBase, "Explicit armless choice must not alter unrelated seeded seatHeight draw");

    // 4. Unknown choice axis and unknown option report at the use with available names, keeping valid sibling standing.
    const badChoices: IAutoMoviePartModel = {
      type: "part-model",
      id: "bad-choices",
      root: {
        part: {
          type: "assembly",
          base: "floor",
          uses: {
            floor: { part: { type: "frame", ports: { a: pt(-1), b: pt(0), c: pt(1) } } },
            badAxis: { part: { type: "reference", target: "part-model", id: "chair" }, choices: { cushion: "plush" } },
            badOption: { part: { type: "reference", target: "part-model", id: "chair" }, choices: { style: "recliner" } },
            good: { part: { type: "reference", target: "part-model", id: "chair" }, choices: { style: "arms" } },
          },
          joins: {
            ja: { type: "fixed", from: { use: "floor", name: "a" }, to: { use: "badAxis", name: "foot" } },
            jb: { type: "fixed", from: { use: "floor", name: "b" }, to: { use: "badOption", name: "foot" } },
            jc: { type: "fixed", from: { use: "floor", name: "c" }, to: { use: "good", name: "foot" } },
          },
          ports: {},
        },
      },
    };
    assert.ok(compiler.add(badChoices).success);
    const badScene = compiler.model.product({ target: "part-model", id: "bad-choices" }, { type: "scene" });
    assert.equal(badScene.success, false);
    const axisErr = badScene.errors.find((e) => e.reason.includes("cushion"));
    const optErr = badScene.errors.find((e) => e.reason.includes("recliner"));
    assert.ok(axisErr && optErr, JSON.stringify(badScene.errors));
    assert.equal(axisErr.kind, "reference");
    assert.equal(optErr.kind, "reference");
    assert.ok(axisErr.path.includes("badAxis") && axisErr.path.includes("choices") && axisErr.path.includes("cushion"), axisErr.path);
    assert.ok(optErr.path.includes("badOption") && optErr.path.includes("choices") && optErr.path.includes("style"), optErr.path);
    assert.deepEqual(axisErr.feasible, { kind: "alternatives", values: ["style"] });
    assert.deepEqual(optErr.feasible, { kind: "alternatives", values: ["armless", "arms"] });
    // Valid sibling `good` still stands in the partial scene value.
    assert.ok(badScene.value !== null && badScene.value.parts.some((p) => p.id.includes("good") && p.id.includes("armrest")));

    // 5. Counterexample: selecting an option whose limits exclude the use's value reports a range error.
    const excludedByLimit: IAutoMoviePartModel = {
      type: "part-model",
      id: "excluded-by-limit",
      root: {
        part: { type: "reference", target: "part-model", id: "chair" },
        choices: { style: "arms" },
        values: { seatHeight: 0.75 }, // exceeds arms limit maximum 0.5 m
      },
    };
    assert.ok(compiler.add(excludedByLimit).success);
    const excludedRes = compiler.model.product({ target: "part-model", id: "excluded-by-limit" }, { type: "scene" });
    assert.equal(excludedRes.success, false, "Option whose limits exclude the use's value must fail");
    assert.ok(excludedRes.errors.some((e) => e.kind === "range"), JSON.stringify(excludedRes.errors));

    // 6. Fresh vs edited vs restored parity.
    const editedPair: IAutoMoviePartModel = {
      ...twoChairs,
      root: {
        part: {
          ...(twoChairs.root.part as IAutoMoviePartAssembly),
          uses: {
            ...(twoChairs.root.part as IAutoMoviePartAssembly).uses,
            withArms: { part: { type: "reference", target: "part-model", id: "chair" }, choices: { style: "armless" } },
          },
          ports: {
            aTop: { use: "withArms", name: "top" },
            bTop: { use: "withoutArms", name: "top" },
          },
        },
      },
    };
    assert.ok(compiler.parts.update(editedPair).success);
    const editedScene = compiler.model.product({ target: "part-model", id: "pair-of-chairs" }, { type: "scene" });
    assert.ok(editedScene.success);
    assert.ok(!editedScene.value.parts.some((p) => p.id.includes("armrest")));
    assert.ok(compiler.parts.update(twoChairs).success);
    const restoredScene = compiler.model.product({ target: "part-model", id: "pair-of-chairs" }, { type: "scene" });
    assert.ok(restoredScene.success);
    assert.deepEqual(restoredScene.value.parts.map((p) => p.id), pairScene.value.parts.map((p) => p.id));

    // 7. Work proof at N = 8 and 2N = 16 uses with 2 options (`arms` / `armless`):
    //    referenced `chair` binds ONLY TWICE (once per option), plus 1 for the enclosing assembly = 3 total binds;
    //    positive control with N distinct values binds N + 1 times.
    for (const count of [8, 16] as const) {
      const binds: string[] = [];
      using workCompiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute" && name === "partModel.bind") binds.push(name);
        },
      });
      const uses: Record<string, IAutoMoviePartUse> = {
        floor: { part: { type: "frame", ports: Object.fromEntries(Array.from({ length: count }, (_, i) => [`p${i}`, pt(i)])) } },
      };
      const joins: Record<string, { readonly type: "fixed"; readonly from: { readonly use: string; readonly name: string }; readonly to: { readonly use: string; readonly name: string } }> = {};
      for (let i: number = 0; i < count; ++i) {
        const key = `c${i}`;
        uses[key] = {
          part: { type: "reference", target: "part-model", id: "chair" },
          choices: { style: i % 2 === 0 ? "arms" : "armless" },
        };
        joins[key] = { type: "fixed", from: { use: "floor", name: `p${i}` }, to: { use: key, name: "foot" } };
      }
      const hall: IAutoMoviePartModel = {
        type: "part-model",
        id: `hall-${count}`,
        root: { part: { type: "assembly", base: "floor", uses, joins, ports: {} } },
      };
      assert.ok(workCompiler.parts.replace([chair, hall]).success);
      const res = workCompiler.model.product({ target: "part-model", id: `hall-${count}` }, { type: "scene" });
      assert.ok(res.success, JSON.stringify(res.success ? null : res.errors));
      // 1 bind for `hall-N` + 2 binds for `chair` (one for `arms`, one for `armless`) = 3 total!
      assert.equal(binds.length, 3, `Expected 1 assembly + 2 chair option binds for N=${count}, got ${binds.length}`);

      // Positive control: N distinct seatHeight values bind `chair` N times (+ 1 assembly = N + 1).
      binds.length = 0;
      const variedUses: Record<string, IAutoMoviePartUse> = { floor: uses["floor"]! };
      for (let i: number = 0; i < count; ++i) {
        variedUses[`c${i}`] = {
          part: { type: "reference", target: "part-model", id: "chair" },
          choices: { style: "arms" },
          values: { seatHeight: 0.42 + i * 0.002 },
        };
      }
      const variedHall: IAutoMoviePartModel = {
        type: "part-model",
        id: `hall-varied-${count}`,
        root: { part: { type: "assembly", base: "floor", uses: variedUses, joins, ports: {} } },
      };
      assert.ok(workCompiler.add(variedHall).success);
      const variedRes = workCompiler.model.product({ target: "part-model", id: `hall-varied-${count}` }, { type: "scene" });
      assert.ok(variedRes.success);
      assert.equal(binds.length, count + 1, `Positive control must bind N+1=${count + 1} times, got ${binds.length}`);
    }
  });
});

describe("assembly draws in the shared model graph", () => {
  const ref = { target: "part-model", id: "upright" } as const;
  const draw: IAutoMovieModelDraw = {
    family: "upright",
    units: { ...METRES, gauge: "m" },
    seed: 97,
    bands: { width: band(0.2, 0.6) },
    choices: { style: {
      value: "plain",
      options: { plain: { figures: { gauge: 0.03 } }, heavy: { figures: { gauge: 0.05 } } },
    } },
    limits: { width: { unit: "m", minimum: 0.1, maximum: 0.7, source: "Stock width" } },
    laws: { height: TWICE },
    constraints: [{ terms: { width: 1 }, maximum: 0.4, reason: "Opening width" }],
  };
  const missing = { type: "reference", target: "part-model", id: "inactive" } as const;
  const heavy = { axis: "style", option: "heavy" } as const;
  const assembly: IAutoMoviePartAssembly = {
    type: "assembly", base: "post", draw, joins: {},
    uses: {
      post: { part: { ...POST, drawing: {
        type: "bevel", width: { dimension: "width" }, height: { dimension: "height" },
        depth: 0.1, inset: 0.01,
      } } },
      byChoice: { when: heavy, part: missing },
      byNumber: { enabled: 0, part: missing },
    },
    variants: [{ when: heavy, uses: { byVariant: { part: missing } } }],
    ports: { end: { use: "post", name: "end" } },
  };
  function upright(root: Partial<IAutoMoviePartUse> = {}): IAutoMoviePartModel {
    return { type: "part-model", id: ref.id, root: { part: assembly, ...root } };
  }

  test("publishes the constrained draw once and prunes inactive references before binding", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    assert.ok(compiler.add(upright({ detail: "low" })).success);
    const result = compiler.model.compile(ref);
    assert.ok(result.success);
    const { dimensions, provenance } = result.value.model;
    const width = dimensions.width!;
    assert.ok(width >= 0.2 && width <= 0.4);
    assert.equal(dimensions.height, width * 2);
    assert.equal(dimensions.gauge, 0.03);
    assert.equal(provenance.models.style, "plain");
    assert.equal(provenance.figures.gauge, "style");
    assert.equal(provenance.units.height, "m");
    assert.deepEqual(provenance.bands.width?.source, source);
    assert.deepEqual(compiler.model.product(ref, { type: "dimensions" }).value, dimensions);
    assert.deepEqual(compiler.model.product(ref, { type: "provenance" }).value, provenance);
    assert.equal(runs.filter((name) => name === "partModel.draw").length, 1);
    assert.equal(runs.filter((name) => name === "partModel.bind").length, 1);
    assert.equal(runs.filter((name) => name === "partModel.compile").length, 1);
    assert.ok(!runs.includes("partModel.drawing"));
    assert.ok(!runs.includes("partModel.law"));
    assert.ok(compiler.update(upright({ detail: "high" })).success);
    const detailed = compiler.model.compile(ref);
    assert.ok(detailed.success);
    assert.deepEqual(detailed.value.model.dimensions, dimensions);
    assert.deepEqual(detailed.value.model.provenance, provenance);
    assert.ok(runs.includes("partModel.drawing"));
    assert.ok(compiler.update(upright({ seed: 31 })).success);
    const changed = compiler.model.product(ref, { type: "dimensions" });
    assert.ok(changed.success);
    assert.notEqual(changed.value.width, width);
    assert.ok(compiler.update(upright({ values: { width: 0.8 } })).success);
    const outside = compiler.model.compile(ref);
    assert.ok(!outside.success && outside.value);
    assert.ok(outside.errors.some((error) => error.segments.slice(-2).join("/") === "values/width"));
    assert.equal(outside.value.model.dimensions.width, 0.8);
  });

  test("shares invariant draw and shape answers while retaining publication ownership", () => {
    const shared = AutoMovieCompiler.createSharedStore();
    try {
      using first = new AutoMovieCompiler({ shared });
      assert.ok(first.add(upright()).success);
      const publication = first.model.compile(ref);
      assert.ok(publication.success);
      const runs: string[] = [];
      using second = new AutoMovieCompiler({
        shared, observe({ type, name }) { if (type === "execute") runs.push(name); },
      });
      assert.ok(second.add(upright()).success);
      const own = second.model.compile(ref);
      assert.ok(own.success);
      assert.deepEqual(own.value.model, publication.value.model);
      assert.ok(!runs.includes("partModel.draw") && !runs.includes("partModel.forms"));
      const foreign = second.model.prepare(publication.value, { tables: [], sites: [] });
      assert.ok(!foreign.success && foreign.value === null);
      assert.ok(second.update(upright({ values: { width: 0.25 } })).success);
      assert.deepEqual(first.model.compile(ref).value?.model, publication.value.model);
    } finally {
      shared.close();
    }
  });

  test("pins both read projections to the same revision across edits and close", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    const revision = compiler.parts.replace([upright({ values: { width: 0.25 } })]);
    assert.ok(revision.success);
    const parts = { controls: [], ports: ["end"] };
    const model = { tables: ["repose"], sites: [] } as const;
    const publication = compiler.model.compile(ref);
    const first = compiler.parts.prepare(ref.id, { ...parts, model });
    const second = compiler.model.prepare(ref, { ...model, parts });
    assert.ok(first.success && second.success && publication.success);
    assert.equal(runs.filter((name) => name === "partModel.compile").length, 1);
    assert.ok(compiler.update(upright({ values: { width: 0.375 } })).success);
    const fresh = compiler.parts.prepare(ref.id, parts);
    assert.ok(fresh.success);
    assert.deepEqual(fresh.value.pose({}).value?.ports.end?.xyz, [0.375, 0.75, 0]);
    fresh.value.close();
    const kept = compiler.model.prepare(publication.value, { ...model, parts });
    assert.ok(kept.success);
    compiler.close();
    runs.length = 0;
    const request = { type: "repose", contacts: {} } as const;
    const expected = first.value.read(request);
    assert.ok(expected.success);
    assert.equal(expected.value.model.dimensions.mass, 1);
    for (const reader of [first.value, second.value, kept.value]) {
      assert.ok(Object.isFrozen(reader));
      assert.equal(reader.revision, revision.value);
      assert.deepEqual(reader.pose({}).value?.ports.end?.xyz, [0.25, 0.5, 0]);
      assert.deepEqual(reader.batch([request, request]), [expected, expected]);
      reader.close();
      const stale = reader.read(request);
      assert.ok(!stale.success && stale.errors[0]?.kind === "stale");
      assert.ok(!reader.pose({}).success);
    }
    assert.deepEqual(runs, []);
  });
});

test("an occurrence can replace a referenced assembly draw and retain scoped provenance", () => {
  const tile: IAutoMoviePartModel = {
    type: "part-model", id: "tile",
    root: { part: {
      type: "assembly", base: "post", uses: { post: { part: POST } }, joins: {},
      draw: {
        family: "tile", units: METRES, laws: { height: TWICE },
        choices: { size: { value: "small", options: { small: { figures: { width: 0.125 } } } } },
      },
    } },
  };
  const ref = { type: "reference", target: "part-model", id: tile.id } as const;
  const holder: IAutoMoviePartModel = {
    type: "part-model", id: "holder",
    root: { part: {
      type: "assembly", base: "base", joins: {},
      uses: {
        base: { part: ref },
        sample: {
          part: ref,
          draw: {
            family: "sample", units: METRES,
            choices: { finish: { options: {
              first: { figures: { width: 0.25 } }, last: { figures: { width: 0.5 } },
            } } },
            laws: { height: TWICE },
          },
          choices: { finish: "last" },
          copies: [
            { key: "a", frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] } },
            { key: "b", frame: { xyz: [4, 0, 0], xyzw: [0, 0, 0, 1] } },
          ],
        },
      },
    } },
  };
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) { if (type === "execute") runs.push(name); },
  });
  assert.ok(compiler.parts.replace([tile, holder]).success);
  const result = compiler.model.compile({ target: "part-model", id: holder.id });
  assert.ok(result.success);
  const { dimensions, provenance } = result.value.model;
  assert.equal(dimensions["base/height"], 0.25);
  assert.equal(provenance.figures["base/width"], "base/size");
  for (const key of ["a", "b"]) {
    const prefix = "sample[" + key + "]/";
    assert.equal(dimensions[prefix + "width"], 0.5);
    assert.equal(dimensions[prefix + "height"], 1);
    assert.equal(provenance.units[prefix + "height"], "m");
    assert.equal(provenance.models[prefix + "finish"], "last");
    assert.equal(provenance.figures[prefix + "width"], prefix + "finish");
    assert.ok(!Object.hasOwn(provenance.models, prefix + "size"));
  }
  assert.equal(runs.filter((name) => name === "partModel.draw").length, 2);
});

describe("installed assembly contracts", () => {
  test.each([false, true])("slot bounds read enclosing metres before local metres, registered=%s", (registered) => {
    function fit(enclosing: number | undefined, local: number, scale = 1) {
      const fill = post({ fixed: { width: 0.2, height: local } });
      const root = row({
        item: {
          ...(registered ? refer("fill") : fill),
          scale,
          slot: { demand: { maxSize: { x: { dimension: "height" } } } },
        },
      }, enclosing === undefined ? {} : {
        draw: { family: "holder", units: { height: "m" }, fixed: { height: enclosing } },
      });
      return read(registered ? { holder: root, fill } : { holder: root }, ["item"]);
    }
    const error = ["range.root.part.uses.item.slot.demand.maxSize.x"];
    assert.deepEqual(fit(0.1, 0.3).refused, error);
    lies(fit(0.3, 0.1).at.item, [0.2, 0.1]);
    assert.deepEqual(fit(undefined, 0.1).refused, error);
    lies(fit(undefined, 0.3).at.item, [0.2, 0.3]);
    assert.deepEqual(fit(0.3, 0.5, 2).refused, error);
    lies(fit(0.1, 0.3, 0.5).at.item, [0.1, 0.15]);
  });

  test("the receiver aligns prior role maps without applying their mount aliases twice", () => {
    const fill = post({ fixed: { width: 0.2, height: 0.3 } });
    const prior = (name: string) => ({
      demand: { mount: "origin" }, names: { ports: { origin: name } },
    });
    const inspect = (first: string, second: string, mount: string) => read({
      holder: row({
        item: refer("fill", {
          slot: {
            prior: [prior(first), prior(second)],
            demand: { mount: "foot" }, names: { ports: { foot: mount } },
          },
        }),
      }),
      fill,
    }, ["item"]);
    lies(inspect("end", "foot", "foot").at.item, [0.2, 0.3]);
    assert.deepEqual(inspect("missing", "absent", "foot").refused, [
      "reference.root.part.uses.item.slot.prior.0.demand.mount",
      "reference.root.part.uses.item.slot.prior.1.demand.mount",
    ]);
  });

  test("assembly bindings override fixed dimensions and disappear with the replaced draw", () => {
    const base = row({ item: { part: POST } });
    assert.ok(base.part.type === "assembly");
    const draw = { family: "original", units: METRES, fixed: { width: 0.1, height: 0.3 } };
    const root = {
      part: { ...base.part, draw, bindings: { width: 0.2 } },
    };
    lies(read({ root }, ["item"]).at.item, [0.2, 0.3]);
    const invalid = { part: { ...root.part, bindings: { absent: 0.2 } } };
    assert.deepEqual(read({ root: invalid }, ["item"]).refused, [
      "reference.root.part.bindings.absent",
    ]);
    lies(read({
      root: { ...invalid, draw: { ...draw, family: "replacement" } },
    }, ["item"]).at.item, [0.1, 0.3]);
  });
});

test("registered root checks prior demands once in order and aligns only its receiving mount", () => {
  const root = post({ fixed: { width: 0.2, height: 0.3 } });
  const model = (limit: number): IAutoMoviePartUse => ({
    ...root,
    slot: {
      prior: [
        { demand: { mount: "origin", maxSize: { x: limit } }, names: { ports: { origin: "foot" } } },
        { demand: { mount: "origin", maxSize: { y: limit } }, names: { ports: { origin: "end" } } },
      ],
      demand: { mount: "origin", maxSize: { x: limit } },
      names: { ports: { origin: "end" } },
    },
  });
  const made = AutoMovieGeometryModel.assemblePart({
    id: "post", root: { part: POST, values: { width: 0.2, height: 0.3 }, draw: { family: "post", units: METRES } },
  });
  assert.ok(made.success);
  const raw = checkPartSlot(made.value, model(0.1).slot!, { x: 0, y: 0, z: 0, w: 1 },
    ["root"], AutoMovieGeometryModel.prepareSlotExtent());
  assert.deepEqual(raw.errors.map(({ severity, kind, segments, value }) =>
    [severity, kind, segments.join("."), value]), [
    ["error", "range", "root.slot.prior.0.demand.maxSize.x", 0.2],
    ["error", "range", "root.slot.prior.1.demand.maxSize.y", 0.3],
    ["error", "range", "root.slot.demand.maxSize.x", 0.2],
  ]);
  // The public report orders findings by their declaration paths.
  const refused = read({ root: model(0.1) }, ["foot", "origin"], (errors) => {
    assert.deepEqual(errors.map((error) => [error.severity, place(error), error.value]), [
      ["error", "range.root.slot.demand.maxSize.x", 0.2],
      ["error", "range.root.slot.prior.0.demand.maxSize.x", 0.2],
      ["error", "range.root.slot.prior.1.demand.maxSize.y", 0.3],
    ]);
  });
  assert.deepEqual(refused.refused, [
    "range.root.slot.demand.maxSize.x",
    "range.root.slot.prior.0.demand.maxSize.x",
    "range.root.slot.prior.1.demand.maxSize.y",
  ]);
  const valid = read({ root: model(0.3) }, ["foot", "origin"]);
  lies(valid.at.foot, [-0.2, -0.3]);
  lies(valid.at.origin, [0, 0]);
  const priorOnly = read({ root: { ...root, slot: { prior: model(0.3).slot!.prior! } } }, ["foot", "end"]);
  lies(priorOnly.at.foot, [0, 0]);
  lies(priorOnly.at.end, [0.2, 0.3]);
});

test.each(["facts", "projection", "binding"] as const)("group %s refuses before emission and retries from the declaration", (path) => {
  const floor = row({});
  assert.ok(floor.part.type === "assembly");
  const shape = floor.part;
  for (const [size, selector, visits] of [[8, "each", 8], [16, "atLast", 2], [0, "empty", 1]] as const) {
    let emitted = 0;
    const root: IAutoMoviePartUse = { part: { ...shape, groups: [{
      count: { name: "legs", value: size, least: 0, reason: "Leg count." }, index: "i",
      [selector]: { get uses() { ++emitted; return { "leg{i}": refer("post") }; } },
    }] } };
    const run = (mode: "bounded" | "observe", limit: number) => {
      const trial = createJobTrial({ occurrences: limit }, mode);
      const debit = (count: number) => {
        if (!trial.debit("occurrences", count)) trial.checkpoint?.("expanding part groups");
      };
      if (path === "facts") readPartFacts(root, undefined, debit);
      else if (path === "projection") projectPartStructure(root, createPartGroupReader(debit));
      else bindPartTree("stand", root, {
        resolve: () => null, outline: () => ({ cyclic: false, draws: false }), visitGroup: debit,
      });
      return trial.usage();
    };
    assert.throws(() => run("bounded", visits - 1), TrialExhausted);
    assert.equal(emitted, 0);
    const observed = run("observe", visits - 1);
    assert.equal(observed.exceeded, "occurrences");
    assert.equal(observed.spent.occurrences, visits);
    assert.ok(emitted > 0);
    const exact = run("bounded", visits);
    assert.equal(exact.exceeded, null);
    assert.equal(exact.spent.occurrences, visits);
  }
});

test("a refused registered group leaves no partial binding and a warm hit emits nothing", () => {
  const floor = row({});
  assert.ok(floor.part.type === "assembly");
  let trial: ReturnType<typeof createJobTrial> | undefined;
  const executions: string[] = [];
  using compiler = new AutoMovieCompiler({
    trial: () => trial,
    observe(event) { if (event.type === "execute") executions.push(event.name); },
  });
  const root: IAutoMoviePartUse = { part: { ...floor.part, groups: [{
    count: { name: "legs", value: 8, least: 0, reason: "Eight legs." }, index: "i", first: 0,
    each: {
      uses: { "leg{i}": post({ fixed: { width: 1, height: 2 } }) },
      joins: { "leg{i}": { type: "fixed", from: { use: "floor", name: "foot" }, to: { use: "leg{i}", name: "foot" } } },
      ports: { "end{i}": { use: "leg{i}", name: "end" } },
    },
  }] } };
  assert.ok(compiler.parts.replace([{ type: "part-model", id: "rack", root }]).success);
  const ask = () => compiler.parts.prepare("rack", { ports: ["end7"], controls: [] });
  trial = createJobTrial({ occurrences: 7 }, "bounded");
  assert.throws(ask, TrialExhausted);
  assert.equal(trial.usage().exceeded, "occurrences");
  for (const warm of [false, true]) {
    executions.length = 0;
    trial = createJobTrial({}, "bounded");
    const ready = ask();
    assert.ok(ready.success);
    try {
      const pose = ready.value.pose({});
      assert.ok(pose.success);
      assert.deepEqual(pose.value.ports.end7!.xyz, [1, 2, 0]);
      assert.equal(executions.includes("partModel.bind"), !warm);
    } finally {
      ready.value.close();
    }
  }
});
