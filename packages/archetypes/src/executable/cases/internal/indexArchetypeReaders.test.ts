import assert from "node:assert/strict";
import { test } from "vitest";

import { discoverPublishedArchetypes } from "./discoverPublishedArchetypes";
import { indexArchetypeReaders } from "./indexArchetypeReaders";

for (const depth of [8, 16])
  test(`indexes a chain of ${depth} members in one descent`, () => {
    const members = Array.from({ length: depth }, (_, i) => `branch${i}`);
    const head = "ReaderRoot";
    const target = [head, ...members].join(".");
    const source = new Map([["one.ts", `${target}.part();`]]);
    const has = Set.prototype.has;
    let visits = 0;
    let index: ReturnType<typeof indexArchetypeReaders>;
    try {
      Set.prototype.has = function (key: unknown) {
        if (key === head || (typeof key === "string" && key.startsWith("branch"))) visits++;
        return has.call(this, key);
      };
      index = indexArchetypeReaders(source, new Set([target]));
    } finally {
      Set.prototype.has = has;
    }
    assert.deepEqual(index(target, "part"), ["one.ts"]);
    assert.deepEqual(index(head, members[0]!), ["one.ts"]);
    assert.deepEqual(index(target, "create"), []);
    assert.ok(visits <= depth + 2, `${visits} lookups for ${depth} members`);
  });

test("keeps type, bracket and nested call readers when resolving a chain", () => {
  const readers = indexArchetypeReaders(new Map([
    ["typed.ts", "const row = (Lamp.group as Shade.Option)!.desk; row.part();"],
    ["dynamic.ts", "Lamp.group[Shade.create()].desk.part();"],
    ["optional.ts", "Lamp?.group?.[\"desk\"]?.part();"],
    ["shadow.ts", "function inspect(Lamp: unknown) { Lamp.group.desk.part(); }"],
  ]), new Set(["Lamp", "Shade"]));
  assert.deepEqual(readers("Lamp.group", null), ["typed.ts", "dynamic.ts", "optional.ts"]);
  assert.deepEqual(readers("Lamp.group.desk", "part"), ["typed.ts", "optional.ts"]);
  assert.deepEqual(readers("Shade", "Option"), ["typed.ts"]);
  assert.deepEqual(readers("Shade", "create"), ["dynamic.ts"]);
});

test("finds whole names and called members in one reading of each text", (): void => {
  let read: number = 0;
  const texts: Map<string, string> = new Map([
    ["call.ts", "Lamp.create({}); Lamp.create({});"],
    ["type.ts", "const lamp: Lamp = given;"],
    ["plain.ts", "register(Lamp);"],
    ["nestedType.ts", "const settings: Kits.Lamp.Options = given;"],
    ["binding.ts", "const Lamp = unrelated;"],
    ["property.ts", "const settings = { Lamp: unrelated };"],
    ["shadow.ts", 'import { Other as Lamp } from "./other"; Lamp.create();'],
    ["other.ts", "Lamp.part(); Lamp.createAll();"],
    ["longer.ts", "FloorLamp.create(); Lamps.create(); Lamp_.create();"],
    ["nested.ts", "Kits.Lamp.create();"],
    ["split.ts", "Lamp .create(); Lamp.\n create();"],
    ["alias.ts", 'import { Lamp as DeskLamp } from "./lamp"; DeskLamp.create();'],
    ["reexport.ts", 'export { Lamp as TableLamp } from "./lamp";'],
    ["starReexport.ts", 'export * as Kits from "./kits";'],
    ["namespace.ts", 'import * as A from "./all"; A.Lamp.create(); A["Lamp"][`part`]();'],
    ["bracket.ts", 'Lamp["create"](); Lamp[`part`]();'],
    ["destructure.ts", "const { create: makeLamp } = Lamp; makeLamp();"],
    ["nsDestructure.ts", 'import * as A from "./all"; const { Lamp: { create } } = A; create();'],
    ["passedRef.ts", "export const PRODUCERS = { get lamp() { return Lamp.create; } };"],
    ["commentOnly.ts", "// Lamp.create();\n/* Lamp.part(); */\nconst x = 1;"],
    [
      "dynamicRegistry.ts",
      'import { AutoMovieArchetypeFamilies } from "./f"; const run = (v: any) => v.create(); void AutoMovieArchetypeFamilies; void run;',
    ],
  ]);
  const paths = indexArchetypeReaders(
    new (class extends Map<string, string> {
      public override *[Symbol.iterator](): MapIterator<[string, string]> {
        for (const entry of texts) {
          ++read;
          yield entry;
        }
      }
    })(),
    new Set(["Lamp", "Kits", "Vase", "AutoMovieArchetypeFamilies"]),
  );

  assert.deepEqual(paths("Lamp", "create"), [
    "call.ts",
    "nested.ts",
    "split.ts",
    "alias.ts",
    "namespace.ts",
    "bracket.ts",
    "destructure.ts",
    "nsDestructure.ts",
    "passedRef.ts",
  ]);
  assert.deepEqual(paths("Lamp", "part"), [
    "other.ts",
    "namespace.ts",
    "bracket.ts",
  ]);
  assert.deepEqual(paths("Lamp", null), [
    "call.ts",
    "type.ts",
    "plain.ts",
    "nestedType.ts",
    "other.ts",
    "nested.ts",
    "split.ts",
    "alias.ts",
    "reexport.ts",
    "namespace.ts",
    "bracket.ts",
    "destructure.ts",
    "nsDestructure.ts",
    "passedRef.ts",
  ]);
  assert.equal(paths("Lamp", "create").includes("commentOnly.ts"), false);
  assert.equal(paths("Lamp", null).includes("reexport.ts"), true);
  assert.equal(paths("Kits", null).includes("starReexport.ts"), true);
  assert.deepEqual(paths("Kits", "Lamp"), ["nestedType.ts", "nested.ts"]);
  assert.deepEqual(paths("AutoMovieArchetypeFamilies", "create"), [
    "dynamicRegistry.ts",
  ]);
  assert.deepEqual(paths("Vase", null), []);
  assert.equal(read, texts.size);
});

test("indexes grouped calls inside binding expressions without counting shadowed names", () => {
  const paths = indexArchetypeReaders(
    new Map([
      ["default.ts", 'import { Lamp } from "./lamp"; const { make = Lamp.create } = opts; make();'],
      ["array.ts", "const [{ run: make = Lamp.create }] = options;"],
      ["key.ts", "const { [Lamp.create()]: picked } = options;"],
      ["local.ts", "function f(Lamp: Other) { Lamp.create(); }"],
      ["nested.ts", "const f = ({ source: Lamp }: Options) => Lamp.create();"],
      ["block.ts", "if (useLocal) { const Lamp = local; Lamp.create(); } Lamp.part();"],
      ["alias.ts", 'import { Lamp as L } from "./lamp"; function f(L: Other) { L.create(); } L.part();'],
      ["sibling.ts", "function f() { const alias = Lamp; alias.part(); } function g() { alias.create(); }"],
    ]),
    new Set(["Lamp"]),
  );
  assert.deepEqual(paths("Lamp", "create"), ["default.ts", "array.ts", "key.ts"]);
  assert.deepEqual(paths("Lamp", "part"), ["block.ts", "alias.ts", "sibling.ts"]);
  assert.deepEqual(paths("Lamp", null), [
    "default.ts", "array.ts", "key.ts", "block.ts", "alias.ts", "sibling.ts",
  ]);
});

test("groups defaulted readers and excludes a shadowed namespace from published uses", () => {
  const files = new Map([
    ["package.json", JSON.stringify({
      publishConfig: { exports: { ".": { types: "./lib/index.d.ts" } } },
    })],
    ["src/index.ts", 'export { Lamp } from "./models/Lamp";'],
    ["src/models/Lamp.ts", "export namespace Lamp { export function create() { return {}; } export function part() { return {}; } }"],
  ]);
  const graph = discoverPublishedArchetypes({
    read: (path) => files.get(path),
    readers: new Map([
      ["packages/motions/src/choose.ts", 'import { Lamp } from "./lamp"; const { make = Lamp.create } = choices;'],
      ["website/src/demo.ts", 'import * as A from "./all"; function use(A: Other) { A.Lamp.create(); } A.Lamp.part();'],
    ]),
  });
  assert.deepEqual(graph.entries.find((call) => call.method === "create")?.uses, {
    motions: ["packages/motions/src/choose.ts"],
  });
  assert.deepEqual(graph.entries.find((call) => call.method === "part")?.uses, {
    website: ["website/src/demo.ts"],
  });
});
