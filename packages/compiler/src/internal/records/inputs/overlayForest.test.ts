import type { IAutoMovieDeclaration, IAutoMovieScene, IAutoMovieSuppliedModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DECLARATION_KINDS } from "../../test/DECLARATION_KINDS";
import { box } from "../../test/box";
import { sequence } from "../../test/sequence";
import { stillBall } from "../../test/stillBall";
import type { IRequest } from "../IRequest";
import { createDatabase } from "../createDatabase";
import { layOver } from "../layOver";
import type { ICollection } from "./ICollection";
import type { IForest } from "./IForest";
import type { IRoot } from "./IRoot";
import { advanceDurability } from "./advanceDurability";
import { collectionKey } from "./collectionKey";
import { emptyForest } from "./emptyForest";
import { indexForest } from "./indexForest";
import { overlayForest } from "./overlayForest";
import { snapshotRoot } from "./snapshotRoot";
import { stage } from "./stage";

function supplied(id: string): IAutoMovieSuppliedModel {
  return {
    type: "supplied-model", id,
    source: { type: "rig", entity: {
      root: { id: "root", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      joints: [], bodies: [], sites: [],
    } },
  };
}

function scene(id: string, act: string): IAutoMovieScene {
  return {
    type: "scene", id, name: null, environment: null, staging: stillBall(act),
  };
}

/** Laying roots over a forest gives what an index of all roots gives. */
function expectEquivalent(base: IForest, nodes: readonly IAutoMovieDeclaration[]): void {
  const additions: readonly IRoot[] = nodes.map((node) => snapshotRoot(DECLARATION_KINDS, new Map(), node, [], []));
  const roots: Map<string, IRoot> = new Map(base.roots);
  const admissions = new Map(base.admissions);
  for (const root of additions) {
    roots.set(root.key, root);
    if (root.told?.length) admissions.set(root.key, root.told);
    else admissions.delete(root.key);
  }
  const reference: IForest = indexForest(base, roots, 100, admissions);
  const actual: IForest = additions.reduce((forest, root, i) => overlayForest(forest, root, 10 + i), base);
  assert.equal(actual.revision, base.revision);
  assert.equal(actual.stamp, 9 + additions.length);
  assert.equal(actual.bytes, reference.bytes);
  assert.deepEqual([...actual.admissions], [...admissions]);
  assert.deepEqual([...actual.roots.entries()], [...reference.roots.entries()]);
  assert.deepEqual([...actual.collections.keys()].sort(), [...reference.collections.keys()].sort());
  for (const [key, expected] of reference.collections) {
    const got: ICollection | undefined = actual.collections.get(key);
    assert.ok(got, `missing collection ${key}`);
    assert.deepEqual([...got.members.entries()], [...expected.members.entries()]);
  }
}

test.each([8, 16])("Keep single root overlay reads independent of untouched siblings (%i)", (n) => {
  const base = stage(emptyForest(DECLARATION_KINDS, 1),
    Array.from({ length: n }, (_, i) => sequence(String(i))), 2).value;
  const key = collectionKey("sequence");
  const before = base.collections.get(key)!;
  let walks = 0;
  for (const map of [base.collections, before.members]) {
    const iterate = map.entries.bind(map);
    for (const method of [Symbol.iterator, "entries"])
      Object.defineProperty(map, method, { value: function* () {
        for (const item of iterate()) {
          ++walks;
          yield item;
        }
      } });
  }
  const last = String(n - 1);
  const snapshots: IForest[] = [];
  for (let i = 0; i < n; ++i) {
    const root = snapshotRoot(DECLARATION_KINDS, base.collections, sequence(last, String(i)), [], []);
    const next = overlayForest(base, root, 3 + i);
    snapshots.push(next);
    assert.equal(next.collections.get(key)!.members.get(last), root.node);
    assert.equal(next.collections.get(key)!.members.get("0"), before.members.get("0"));
    assert.equal(next.collections.get(key)!.members.get("absent"), undefined);
  }
  const pointReads = walks;
  const order = Array.from({ length: n }, (_, i) => String(i));
  for (const [i, next] of snapshots.entries()) {
    assert.deepEqual([...next.collections.get(key)!.members.keys()], order);
    assert.equal(next.collections.get(key)!.members.get(last)!.data["name"], String(i));
  }
  assert.equal(before.members.get(last)!.data["name"], null);
  assert.equal(pointReads, 0);
});

test.each([8, 16])("the first %i inline names need no content hashes", (n) => {
  const db = createDatabase();
  try {
    const base = db.snapshot("")!;
    const request: IRequest = {
      store: db.store, number: 1, base, bases: new Set(), running: new Map(),
      aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
    };
    const place = { entry: "", view: "0::", base, forest: base, chain: [], owner: undefined };
    const make = (id: string, name: string) =>
      snapshotRoot(DECLARATION_KINDS, base.collections, sequence(id, name), [], []);
    let reads = 0;
    const roots = Array.from({ length: n }, (_, i) => new Proxy(make(String(i), "first"), {
      get(target, key, receiver) {
        if (key === "content") ++reads;
        return Reflect.get(target, key, receiver);
      },
    }));
    const laid = roots.map((root) => layOver(request, place, [root]));
    for (const [i, root] of roots.entries()) assert.equal(layOver(request, place, [root]).forest, laid[i]!.forest);
    const initial = reads;
    const first = laid[0]!.forest;
    assert.equal(layOver(request, place, [make("0", "first")]).forest, first);
    assert.notEqual(layOver(request, place, [make("0", "next")]).forest, first);
    assert.equal(layOver(request, place, [make("0", "first")]).forest, first);
    assert.equal(initial, 0);
  } finally {
    db.close();
  }
});

test.each([0, 1, 2, 8, 16])("maximum durability stops before %i irrelevant children", (n) => {
  const kinds = new Map(DECLARATION_KINDS);
  const model = snapshotRoot(kinds, new Map(), box(), [], []);
  const low = snapshotRoot(kinds, new Map(), sequence("low"), [], []);
  let reads = 0;
  const get = kinds.get.bind(kinds);
  kinds.get = (type) => {
    ++reads;
    return get(type);
  };
  const children = Array.from({ length: n }, () => low.node);
  const costs: number[] = [];
  for (const root of [
    { ...model, children },
    { ...low, children: [model.node, ...children] },
    { ...low, children: [...children, model.node] },
  ]) {
    reads = 0;
    assert.deepEqual(advanceDurability([1, 1, 1], [root], 2, kinds), [2, 2, 2]);
    costs.push(reads);
  }
  assert.deepEqual(advanceDurability([1, 1, 1], [low], 3, kinds), [3, 1, 1]);
  assert.deepEqual(costs, [1, 2, n + 2]);
});

test.each([16, 32])("an overlay or single edit does not copy or regroup %i unrelated roots", (count) => {
  const base = stage(emptyForest(DECLARATION_KINDS, 1), [
    box(), ...Array.from({ length: count }, (_, i) => sequence(String(i))),
  ], 2).value;
  let walks = 0;
  let visits = 0;
  for (const root of base.roots.values()) {
    if (root.node.type !== "sequence") continue;
    const children = root.children;
    Object.defineProperty(root, "children", { get() { ++visits; return children; } });
  }
  const iterate = base.roots.entries.bind(base.roots);
  Object.defineProperty(base.roots, Symbol.iterator, {
    value() { ++walks; return iterate(); },
  });
  const changed = snapshotRoot(DECLARATION_KINDS, base.collections, box(2), [], []);
  const laid = overlayForest(base, changed, 3);
  assert.equal(laid.roots.get(changed.key), changed);
  assert.equal(laid.roots.size, count + 1);
  const copied = walks;
  const edited = stage(base, { update: [box(2)] }, 4);
  assert.ok(edited.success);
  assert.deepEqual({ copied, visits }, { copied: 0, visits: 0 });
  assert.deepEqual([...laid.roots.keys()], [...edited.value.roots.keys()]);
});

test.each([8, 16])("switching one of %i model kinds defers ordering until enumeration", (count) => {
  const before = supplied("before");
  const after = supplied("after");
  const neighbors = Array.from({ length: count - 1 }, (_, i) => ({ ...box(), id: "box-" + i }));
  const initial = stage(emptyForest(DECLARATION_KINDS, 1),
    [before, neighbors[0]!, box(), after, ...neighbors.slice(1)], 2);
  assert.ok(initial.success);
  const base = initial.value;
  const models = collectionKey("model");
  const assets = collectionKey("supplied-model");
  const inserted = snapshotRoot(DECLARATION_KINDS, base.collections, supplied("box"), [], []);
  const original = base.roots.get(inserted.key)!;
  let visits = 0;
  // The members of a kind can be listed by entry or by value. Both count.
  function observe(list: object, method: "values" | typeof Symbol.iterator): void {
    const iterate = (list as ReadonlyMap<string, unknown>)[method].bind(list);
    Object.defineProperty(list, method, { *value() {
      for (const entry of iterate()) {
        ++visits;
        yield entry;
      }
    } });
  }
  for (const list of [base.roots, base.collections.get(models)!.members, base.collections.get(assets)!.members])
    for (const method of ["values", Symbol.iterator] as const) observe(list, method);
  const switched = overlayForest(base, inserted, 3);
  const restored = overlayForest(switched, original, 4);
  const switchedModels = switched.collections.get(models)!.members;
  const switchedAssets = switched.collections.get(assets)!.members;
  const restoredModels = restored.collections.get(models)!.members;
  assert.equal(switchedModels.size, count - 1);
  assert.equal(switchedModels.has("box"), false);
  assert.equal(switchedAssets.size, 3);
  assert.equal(switchedAssets.get("box"), inserted.node);
  assert.equal(switchedAssets.get("after"), base.collections.get(assets)!.members.get("after"));
  assert.equal(restored.collections.get(assets)!.members.has("box"), false);
  assert.equal(restoredModels.size, count);
  assert.equal(restoredModels.get("box"), original.node);
  assert.equal(visits, 0);
  assert.deepEqual([...switchedAssets.keys()], ["before", "box", "after"]);
  assert.deepEqual([...restoredModels.keys()], [...base.collections.get(models)!.members.keys()]);
  assert.deepEqual([...restored.collections.get(assets)!.members.keys()], ["before", "after"]);
  // Each kind is merged from its own members: the two assets and the models, once each.
  assert.equal(visits, count + 2);
});

test.each([8, 16])("nested overlays select one of %i scenes without copying siblings or refusals", (count) => {
  const rows = Array.from({ length: count }, (_, i) => scene("scene-" + i, "act"));
  const initial = stage(emptyForest(DECLARATION_KINDS, 1), rows, 2);
  assert.ok(initial.success);
  const refusal = stage(initial.value, {
    update: rows.map((row) => ({ ...row, unsupported: Symbol("bad") })),
  }, 3);
  assert.ok(!refusal.success);
  const base = refusal.value;
  const parent = collectionKey("scene");
  const chosen = rows.at(-1)!;
  const own = collectionKey("staging", [chosen]);
  const sibling = collectionKey("staging", [rows[0]!]);
  const named = scene(chosen.id, "edited");
  const clean = snapshotRoot(DECLARATION_KINDS, base.collections, named, [], []);
  const located = { ...named, location: { file: "scene", line: 0, column: 1 } };
  const partial = snapshotRoot(DECLARATION_KINDS, base.collections, located, [], [], []);
  assert.ok(partial.told?.length);
  const old = base.collections.get(parent)!;
  const unrelated = base.collections.get(sibling)!;
  const previous = base.admissions.get(clean.key);
  assert.ok(previous?.length);
  let visits = 0;
  function observe<T>(map: ReadonlyMap<string, T>): void {
    for (const method of ["entries", "keys", "values", Symbol.iterator] as const) {
      const iterate = map[method].bind(map);
      Object.defineProperty(map, method, { *value() {
        for (const item of iterate()) {
          ++visits;
          yield item;
        }
      } });
    }
  }
  observe(base.roots);
  observe(base.collections);
  observe(base.admissions);
  observe(old.members);
  observe(unrelated.members);
  const edited = overlayForest(base, partial, 4);
  const repaired = overlayForest(edited, clean, 5);
  assert.equal(edited.admissions.get(clean.key), partial.told);
  assert.equal(edited.admissions.size, count);
  assert.equal(repaired.admissions.has(clean.key), false);
  assert.equal(repaired.admissions.get(clean.key), undefined);
  assert.equal(repaired.admissions.size, count - 1);
  assert.equal(base.admissions.get(clean.key), previous);
  for (const view of [edited, repaired]) {
    assert.equal(view.revision, base.revision);
    assert.equal(view.collections.get(parent)!.members.get(chosen.id), view.roots.get(clean.key)!.node);
    assert.equal(view.collections.get(own)!.members.has("act"), false);
    assert.ok(view.collections.get(own)!.members.has("edited"));
    assert.equal(view.collections.get(sibling), unrelated);
    assert.ok(unrelated.members.has("act"));
  }
  assert.equal(visits, 0);
  assert.deepEqual([...repaired.collections.get(parent)!.members.keys()], rows.map(({ id }) => id));
  assert.deepEqual([...repaired.admissions], [...base.admissions].filter(([key]) => key !== clean.key));
  assert.deepEqual([...base.collections.get(own)!.members.keys()], ["act"]);
  expectEquivalent(base, [named, chosen, named]);
});

test("a root that is new, equal in name, of another kind or with children is laid over without a visit to the others", (): void => {
  const staged: ReturnType<typeof stage> =
    stage(emptyForest(DECLARATION_KINDS, 1), [box(1), supplied("other-rig"), scene("stage", "act-a"), sequence("unrelated", "keep")], 2);
  assert.ok(staged.success);
  const base: IForest = staged.value;
  const unrelated: IRoot = [...base.roots.values()].find(({ node }) => node.id === "unrelated")!;
  const { bytes }: IRoot = unrelated;
  let visits: number = 0;
  Object.defineProperty(unrelated, "bytes", {
    get(): number {
      ++visits;
      return bytes;
    },
  });
  const overlaid: IForest = overlayForest(base, snapshotRoot(DECLARATION_KINDS, new Map(), { ...box(2), id: "extra" }, [], []), 3);
  assert.equal(visits, 0);
  assert.equal(overlaid.roots.size, base.roots.size + 1);

  expectEquivalent(base, [{ ...box(2), id: "extra" }]);
  expectEquivalent(base, [box(4)]);
  expectEquivalent(base, [scene("stage", "act-b")]);
  expectEquivalent(base, [supplied("box")]);
  expectEquivalent(base, [supplied("box"), supplied("z-rig")]);
  // The last one of a name stays.
  expectEquivalent(base, [box(2), box(5), sequence("extra-p")]);
});
