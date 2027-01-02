import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
  IAutoMovieScene,
  IAutoMovieSequence,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import vm from "node:vm";
import { test, vi } from "vitest";

import { DECLARATION_KINDS } from "../../test/DECLARATION_KINDS";
import { box } from "../../test/box";
import { stillBall } from "../../test/stillBall";
import { createDatabase } from "../createDatabase";
import { digestIds } from "../digestIds";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { collectionKey } from "./collectionKey";
import { createPositionsDigester } from "./createPositionsDigester";
import { digestPositions } from "./digestPositions";
import { emptyForest } from "./emptyForest";
import { stage } from "./stage";

const location: IAutoMovieCompilerLocation = { file: "a", line: 1, column: 1 };
const sequence: IAutoMovieSequence = {
  type: "sequence", id: "one", name: null, location,
  rate: { numerator: 24, denominator: 1 }, entries: [],
};

test("digestPositions encodes empty positions lazily once on cold demand and zero times on repeated demands", (): void => {
  const bareA: IAutoMovieSequence = {
    type: "sequence",
    id: "bareA",
    name: null,
    rate: { numerator: 24, denominator: 1 },
    entries: [],
  };
  const bareB: IAutoMovieSequence = {
    type: "sequence",
    id: "bareB",
    name: null,
    rate: { numerator: 30, denominator: 1 },
    entries: [],
  };
  const expectedEmpty: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    AutoMovieGeometryPlainContentOperations.encodePlainContent([]).bytes,
  );
  const expectedLocated: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    AutoMovieGeometryPlainContentOperations.encodePlainContent([[[], location]]).bytes,
  );
  // Bundled files can share a warmed module digester across a worker. Exercise a fresh
  // instance of the same implementation alongside actual unlocated `root.positions` reads.
  const freshDigestPositions = createPositionsDigester();
  assert.notEqual(freshDigestPositions, digestPositions);
  const subarraySpy = vi.spyOn(Uint8Array.prototype, "subarray");
  try {
    // 1. Staging two unlocated roots does not encode empty positions before `.positions` is demanded.
    subarraySpy.mockClear();
    const staged = stage(emptyForest(DECLARATION_KINDS, 1), [bareA, bareB], 2);
    assert.ok(staged.success);
    const [rootA, rootB] = [...staged.value.roots.values()];
    assert.ok(rootA !== undefined && rootB !== undefined);
    assert.equal(
      subarraySpy.mock.calls.filter(([start, end]) => start === 0 && end === 2).length,
      0,
    );

    // 2. Cold fresh digester encodes `[]` once on first empty demand and zero times across repeated/second-root demands,
    // without touching any property of `data`.
    let dataReads: number = 0;
    const watchedData = new Proxy(rootA.node.data, {
      get(target, prop, receiver) {
        ++dataReads;
        return Reflect.get(target, prop, receiver);
      },
      ownKeys(target) {
        ++dataReads;
        return Reflect.ownKeys(target);
      },
    });
    subarraySpy.mockClear();
    const first = freshDigestPositions(watchedData, rootA.locations);
    assert.equal(first, expectedEmpty);
    assert.equal(dataReads, 0);
    assert.equal(
      subarraySpy.mock.calls.filter(([start, end]) => start === 0 && end === 2).length,
      1,
    );

    subarraySpy.mockClear();
    for (let i: number = 0; i < 4; ++i) {
      assert.equal(freshDigestPositions(watchedData, rootA.locations), expectedEmpty);
      assert.equal(freshDigestPositions(rootB.node.data, rootB.locations), expectedEmpty);
    }
    assert.equal(dataReads, 0);
    assert.equal(
      subarraySpy.mock.calls.filter(([start, end]) => start === 0 && end === 2).length,
      0,
    );

    // 3. Real unlocated `root.positions` on two roots both equal the independently encoded empty digest;
    // once warmed, subsequent root reads and repeats perform zero empty encodings.
    assert.equal(rootA.positions, expectedEmpty);
    subarraySpy.mockClear();
    assert.equal(rootB.positions, expectedEmpty);
    for (let i: number = 0; i < 4; ++i) {
      assert.equal(rootA.positions, expectedEmpty);
      assert.equal(rootB.positions, expectedEmpty);
    }
    assert.equal(
      subarraySpy.mock.calls.filter(([start, end]) => start === 0 && end === 2).length,
      0,
    );

    // 4. Positive control & moved-line counterexample: located roots match independent `[[[], location]]` digest,
    // cache per root, and change when their source line moves.
    const locatedStaged = stage(emptyForest(DECLARATION_KINDS, 1), [sequence], 2);
    assert.ok(locatedStaged.success);
    const locatedRoot = [...locatedStaged.value.roots.values()][0]!;
    subarraySpy.mockClear();
    const locDigest = locatedRoot.positions;
    assert.equal(locDigest, expectedLocated);
    assert.notEqual(locDigest, expectedEmpty);
    assert.ok(subarraySpy.mock.calls.length > 0);
    subarraySpy.mockClear();
    assert.equal(locatedRoot.positions, locDigest);
    assert.equal(subarraySpy.mock.calls.length, 0);

    const movedLocation: IAutoMovieCompilerLocation = { ...location, line: 8 };
    const movedStaged = stage(
      locatedStaged.value,
      [{ ...sequence, location: movedLocation }],
      3,
    );
    assert.ok(movedStaged.success);
    const movedRoot = [...movedStaged.value.roots.values()][0]!;
    assert.notEqual(movedRoot.positions, locDigest);
    assert.equal(
      movedRoot.positions,
      AutoMovieGeometryPicture.digestAutoMovieBytes(
        AutoMovieGeometryPlainContentOperations.encodePlainContent([[[], movedLocation]]).bytes,
      ),
    );
  } finally {
    subarraySpy.mockRestore();
  }
});

test.each([8, 16])("collection roots are refused before naming %i edits or overlays", (count) => {
  for (const brands of [undefined, types]) {
    const db = createDatabase({ brands });
    let names = 0;
    let executions = 0;
    const run = () => {
      ++executions;
      return { success: true, value: 1 } as const;
    };
    try {
      assert.ok(db.submit("", [sequence]).success);
      const initial = db.snapshot("");
      const masked = Array.from({ length: count }, (_, i) => {
        const target = [new Map(), new Set(), new ArrayBuffer(2), new SharedArrayBuffer(2)][i % 4]!;
        const input = Object.assign(target, sequence);
        Object.setPrototypeOf(input, i % 8 < 4 ? null : Object.prototype);
        Object.defineProperty(input, "id", { get() { ++names; return sequence.id; } });
        return input;
      });
      const edited = db.submit("", { update: masked });
      assert.ok(!edited.success);
      assert.deepEqual(edited.errors.map(({ kind, segments }) => [kind, segments]),
        masked.map((_, i) => ["unsupported", ["update", i]]));
      assert.equal(db.snapshot(""), initial);
      const layered = db.bind("", masked)({}, run);
      assert.ok(!layered.success);
      assert.equal(layered.errors.length, count);
      const request = db.bind("", []);
      for (const local of masked) {
        for (const result of [request.extend(local)({}, run), request({ local }, run)]) {
          assert.ok(!result.success);
          assert.deepEqual(result.errors.map(({ kind }) => kind), ["unsupported"]);
        }
      }
      assert.deepEqual([names, executions], [0, 0]);
      const replaced = db.submit("", [Object.assign(new Map(), sequence)]);
      assert.ok(!replaced.success);
      assert.deepEqual(replaced.errors.map(({ kind, segments }) => [kind, segments]), [["unsupported", [0]]]);
      const seqKey = [...initial!.roots.keys()][0]!;
      assert.equal(db.snapshot("")!.roots.get(seqKey), initial!.roots.get(seqKey));
      assert.deepEqual(
        db.snapshot("")!.admissions.get(seqKey)?.map(({ kind, segments }) => [kind, segments]),
        [["unsupported", [0]]],
      );
    } finally {
      db.close();
    }
  }
});

test("child names scope a layout through each space and duplicates point to the literal name", () => {
  const base = emptyForest(DECLARATION_KINDS, 1);
  const plan: IAutoMoviePartSpace = {
    type: "space", id: "room", places: [],
    layout: { type: "environment", id: "floor", entries: [] },
  };
  const child = (name: string, space: IAutoMoviePartSpace) =>
    ({ name, space, frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }) as const;
  const wing: IAutoMoviePartSpace = { type: "space", id: "wing", places: [], children: [child("b", plan)] };
  const yard: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "yard", entries: [],
    space: { ...wing, children: [child("a/b", plan), child("a", wing)] },
  };
  const built = stage(base, [yard], 2);
  assert.ok(built.success);
  const root = [...built.value.roots.values()][0]!;
  assert.deepEqual(root.children.map(({ scope, id }) => [...scope.map((owner) => owner.id), id]),
    [["yard", "a/b", "floor"], ["yard", "a", "b", "floor"]]);
  const empty: IAutoMoviePartSpace = { type: "space", id: "bare", places: [] };
  const duplicate = stage(base, [{ ...yard, space: { ...wing, children: [child("a/b", empty), child("a/b", empty)] } }], 3);
  assert.ok(!duplicate.success);
  assert.deepEqual(duplicate.errors.map(({ kind, segments, value }) => [kind, segments, value]),
    [["duplicate", [0, "space", "children", 1, "name"], "a/b"]]);
});

test("a declared and a supplied model cannot share an id, and a function is refused at its place", (): void => {
  const supplied: IAutoMovieSuppliedModel = {
    type: "supplied-model", id: "box", location: { file: "rig.ts", line: 2, column: 1 },
    source: { type: "rig", entity: {
      root: { id: "root", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      joints: [], bodies: [], sites: [],
    } },
  };
  const duplicate: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [{ ...box(), location: { file: "box.ts", line: 1, column: 1 } }, supplied], 2);
  assert.ok(!duplicate.success);
  assert.equal(duplicate.errors[0]!.kind, "duplicate");
  assert.deepEqual(duplicate.errors[0]!.sources.map((source) => source.file), ["box.ts", "rig.ts"]);
  const invalid: IAutoMovieSequence & { payload: { build(): number } } = {
    ...sequence, payload: { build: (): number => 1 },
  };
  const refused: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [invalid], 2);
  assert.ok(!refused.success);
  assert.equal(refused.errors[0]!.kind, "function");
  assert.deepEqual(refused.errors[0]!.segments, [0, "payload", "build"]);
});

test("buffers are copied and map keys are ordered without a change of what was handed over", (): void => {
  const bytes: Uint8Array = new Uint8Array([1, 2, 3]);
  const shared: Uint8Array = new Uint8Array(new SharedArrayBuffer(2));
  shared.set([4, 5]);
  const payload: Map<number, Uint8Array> = new Map([[10, bytes], [2, bytes.subarray(1)], [3, shared]]);
  const input: IAutoMovieSequence & { payload: typeof payload } = { ...sequence, payload };
  const accepted: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [input], 2);
  assert.ok(accepted.success);
  bytes.fill(0);
  shared.fill(0);
  const saved: unknown = [...accepted.value.roots.values()][0]!.node.data.payload;
  assert.ok(saved instanceof Map);
  assert.deepEqual([...saved.keys()], [2, 3, 10]);
  assert.deepEqual([...payload.keys()], [10, 2, 3]);
  assert.deepEqual(saved.get(2), new Uint8Array([2, 3]));
  assert.equal(saved.get(2).byteOffset, 0);
  assert.equal(saved.get(2).buffer.byteLength, 2);
  assert.deepEqual(saved.get(3), new Uint8Array([4, 5]));
  assert.deepEqual(saved.get(10), new Uint8Array([1, 2, 3]));
});

test("map path snapshots preserve holes and reject only the repeated structural key", () => {
  const hole = new Array<unknown>(1);
  const own = [undefined];
  const payload = new Map<unknown[], string>([[own, "present"], [hole, "absent"]]);
  const input = { ...sequence, payload };
  const start = emptyForest(DECLARATION_KINDS, 1);
  const first = stage(start, [input], 2);
  assert.ok(first.success);
  const saved = [...first.value.roots.values()][0]!.node.data.payload;
  assert.ok(saved instanceof Map);
  assert.deepEqual([...saved], [[Array(1), "absent"], [[undefined], "present"]]);
  hole[0] = undefined;
  const duplicate = stage(first.value, { update: [input] }, 3);
  assert.ok(!duplicate.success);
  assert.deepEqual(duplicate.errors.map(({ kind, segments }) => [kind, segments]),
    [["duplicate", ["update", 0, "payload", 1]]]);
  assert.deepEqual([...saved], [[Array(1), "absent"], [[undefined], "present"]]);
  delete hole[0];
  const restored = stage(first.value, { update: [input] }, 4);
  const fresh = stage(start, [input], 4);
  assert.ok(restored.success && fresh.success);
  for (const result of [restored, fresh]) {
    const current = [...result.value.roots.values()][0]!.node.data.payload;
    assert.ok(current instanceof Map);
    assert.deepEqual([...current], [...saved]);
  }
});

test("replacing transferred bytes with an empty view revises the field and its digest", () => {
  const input = (payload: Float32Array) => ({ ...sequence, payload });
  const start = emptyForest(DECLARATION_KINDS, 1);
  const first = stage(start, [input(Float32Array.of(1, 2, 3))], 2);
  assert.ok(first.success);
  const before = [...first.value.roots.values()][0]!;
  const original = before.node.fields.get("payload")!;
  const digest = original.digest;
  const saved = before.node.data.payload;
  assert.ok(saved instanceof Float32Array);
  const moved = structuredClone(saved, { transfer: [saved.buffer] });
  assert.deepEqual(moved, Float32Array.of(1, 2, 3));
  const empty = input(new Float32Array(0));
  const edited = stage(first.value, { update: [empty] }, 3);
  const fresh = stage(start, [empty], 3);
  assert.ok(edited.success && fresh.success);
  const revised = [...edited.value.roots.values()][0]!;
  const field = revised.node.fields.get("payload")!;
  assert.notEqual(revised, before);
  assert.notEqual(field, original);
  assert.notEqual(field.digest, digest);
  assert.equal(field.digest, [...fresh.value.roots.values()][0]!.node.fields.get("payload")!.digest);
  assert.equal(stage(edited.value, [empty], 4).value, edited.value);
});

test("an edit leaves the collections of every other kind, and the ids of its own", (): void => {
  const edit = (prior: IForest, change: Parameters<typeof stage>[1]): IForest => {
    const next: ReturnType<typeof stage> = stage(prior, change, prior.stamp + 1);
    assert.ok(next.success);
    return next.value;
  };
  const [models, sequences] = [collectionKey("model"), collectionKey("sequence")];
  const first: IForest = edit(emptyForest(DECLARATION_KINDS, 1), [sequence, box()]);
  const ids: string = digestIds(first.collections.get(sequences));

  const renamed: IForest = edit(first, { update: [{ ...sequence, name: "New" }] });
  assert.equal(renamed.collections.get(models), first.collections.get(models));
  assert.notEqual(renamed.collections.get(sequences), first.collections.get(sequences));
  // The digest of the ids goes on without a second look at them.
  assert.equal(renamed.collections.get(sequences)!.ids, ids);

  const added: IForest = edit(renamed, { add: [{ ...sequence, id: "two" }] });
  assert.equal(added.collections.get(models), first.collections.get(models));
  assert.equal(added.collections.get(sequences)!.ids, undefined);
  assert.notEqual(digestIds(added.collections.get(sequences)), ids);
});

test("a declaration of a kind that nobody registered is told, and the others come in", (): void => {
  const stranger = { ...sequence, type: "orchard", id: "plums" } as unknown as IAutoMovieSequence;
  const taken: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [stranger, box()], 2);
  assert.ok(!taken.success);
  assert.deepEqual(taken.errors.map(({ kind, path }) => [kind, path]), [["unsupported", "$[0].type"]]);
  assert.deepEqual([...taken.value.roots.values()].map(({ node }) => node.id), ["box"]);
});

test.each([
  { keys: [["a", 1], ["a", 1]], kind: "duplicate", index: 1 },
  { keys: [{ id: 1 }, { id: 2 }], kind: "unsupported", index: 0 },
])("$kind map keys are refused when they come in", ({ keys, kind, index }): void => {
  const payload: Map<unknown, number> = new Map();
  for (const key of keys) payload.set(key, payload.size);
  const input: IAutoMovieSequence & { payload: typeof payload } = { ...sequence, payload };
  const result: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [input], 2);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.kind, kind);
  assert.deepEqual(result.errors[0]!.segments, [0, "payload", index]);
  assert.deepEqual(result.errors[0]!.sources, [sequence.location]);
});

test("what is wrong with one declaration is told and takes nothing from the others", (): void => {
  const first: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [sequence], 2);
  assert.ok(first.success);
  const original: IForest = first.value;
  const rejected: ReturnType<typeof stage> = stage(original, {
    add: [{ ...sequence, location: { ...location, line: 2 } }],
    update: [{ ...sequence, id: "unknown" }],
    remove: [sequence],
  }, 3);
  assert.ok(!rejected.success);
  assert.deepEqual(rejected.errors.map((error) => error.kind), ["duplicate", "reference", "duplicate"]);
  assert.deepEqual(rejected.errors[0]!.sources.map((source) => source.line), [1, 2]);
  assert.equal(rejected.value, original);
  assert.equal(stage(original, {}, 3).value, original);
  assert.equal(stage(original, [sequence], 3).value, original);
  assert.equal(stage(original, [], 3).value.roots.size, 0);
  const misplaced: ReturnType<typeof stage> = stage(original, {
    update: [{ ...sequence, location: { file: "bad", line: 0, column: 1 } }],
  }, 3);
  assert.ok(!misplaced.success);
  assert.equal(misplaced.errors[0]!.path, "$.update[0].location");
  // A position is no content, so the declaration comes in without it.
  assert.deepEqual([...misplaced.value.roots.values()].map(({ node }) => [node.id, node.sources]), [["one", []]]);

  const broken: IAutoMovieSequence & { payload(): number } = { ...sequence, payload: (): number => 1 };
  const partly: ReturnType<typeof stage> = stage(original, [{ ...sequence, id: "zero" }, broken, { ...broken, id: "new" }, box()], 3);
  assert.ok(!partly.success);
  assert.equal(partly.errors.length, 2);
  // The former one stays in its place, and one that was never sound is left out.
  const kept: readonly IRoot[] = [...partly.value.roots.values()];
  assert.deepEqual(kept.map(({ node }) => node.id), ["zero", "one", "box"]);
  assert.equal(kept[1], [...original.roots.values()][0]);
  const mixed: ReturnType<typeof stage> = stage(original, { add: [box()], update: [{ ...sequence, id: "unknown" }], remove: [sequence] }, 3);
  assert.ok(!mixed.success);
  assert.deepEqual([...mixed.value.roots.values()].map(({ node }) => node.id), ["box"]);
});

test("a declaration without a source position is kept with all that is declared in it, and what is wrong names it by its path", (): void => {
  const inner: IAutoMovieScene = {
    type: "scene", id: "yard", name: null, environment: null, staging: stillBall("act"),
  };
  const user: IAutoMovieScene = {
    type: "scene", id: "copy", name: null, environment: null,
    staging: { type: "reference", id: "act", target: "staging", scope: [{ type: "scene", id: "yard" }] },
  };
  const taken: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [inner, user], 2);
  assert.ok(taken.success);
  const [yard, copy]: readonly IRoot[] = [...taken.value.roots.values()];
  assert.deepEqual(yard!.node.sources, []);
  assert.deepEqual(yard!.children.map(({ type, id }) => [type, id]), [["rig", "ball"], ["staging", "act"]]);
  // The owners that a reference names are no declarations.
  assert.deepEqual(copy!.children, []);

  const twice: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [inner, inner], 2);
  assert.ok(!twice.success);
  assert.deepEqual(twice.errors.map(({ kind, path, sources }) => [kind, path, sources]), [["duplicate", "$[1].id", []]]);
});

test("a light set that repeats an id is told at both places, and its environment comes in", (): void => {
  const dusk = (line: number): object => ({ id: "dusk", lights: [], location: { ...location, line } });
  const yard = {
    type: "environment", id: "yard", location, entries: [], lightSets: [dusk(2), dusk(3)],
  } as object as IAutoMovieEnvironmentDeclaration;
  const taken: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [yard], 2);
  assert.ok(!taken.success);
  assert.deepEqual(taken.errors.map(({ kind, path, sources }) => [kind, path, sources.map(({ line }) => line)]),
    [["duplicate", "$[0].lightSets[1].id", [2, 3]]]);
  assert.deepEqual([...taken.value.roots.values()].map(({ node }) => node.id), ["yard"]);
});

test("entries of an environment share an id only as options that exclude each other", (): void => {
  const stop = (option?: string): object => ({ type: "place", id: "stop", ...(option && { when: { axis: "line", option } }) });
  const kindsOf = (...entries: readonly object[]): readonly string[] => {
    const yard = { type: "environment", id: "yard", location, entries } as object as IAutoMovieEnvironmentDeclaration;
    const taken: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [yard], 2);
    return taken.success ? [] : taken.errors.map(({ kind }) => kind);
  };
  assert.deepEqual(kindsOf(stop("tram"), stop("taxi")), []);
  assert.deepEqual(kindsOf(stop("tram"), stop("taxi"), stop("tram")), ["duplicate"]);
  assert.deepEqual(kindsOf(stop(), stop("taxi")), ["duplicate"]);
  assert.deepEqual(kindsOf({ id: "stop" }), ["range"]);
});

test.each([8, 16])("classifies %i collection rows before reading any row names", (count) => {
  for (const brands of [undefined, types]) {
    const base = emptyForest(DECLARATION_KINDS, 1, brands);
    const input = (entries: readonly object[]) => ({ ...sequence, entries }) as IAutoMovieSequence;
    const maps = Array.from({ length: count }, (_, i) => new Map([["key", i]]));
    const local = stage(base, [input(maps)], 2);
    assert.ok(local.success);
    let ids = 0;
    const rows = maps.map((map, i) => {
      const row = i % 2 === 0 ? Object.setPrototypeOf(map, null) : Object.setPrototypeOf(map, Object.prototype);
      Object.defineProperty(row, "id", { get() { ++ids; throw new Error("not a record"); } });
      return row;
    });
    const foreign = vm.runInNewContext("new Map([['key', 0]])") as object;
    rows[0] = foreign;
    const result = stage(base, [input(rows)], 2);
    assert.ok(result.success);
    assert.deepEqual([...result.value.roots.values()][0]!.node.data, [...local.value.roots.values()][0]!.node.data);
    assert.equal(ids, 0);
  }
});

test("unsupported collection rows keep the previous declaration and all ordered errors", () => {
  for (const brands of [undefined, types]) {
    const initial = stage(emptyForest(DECLARATION_KINDS, 1, brands), [sequence], 2);
    assert.ok(initial.success);
    const rows = [new Set([1]), new SharedArrayBuffer(4)].flatMap((value) =>
      [null, Object.prototype].map((proto) => Object.setPrototypeOf(structuredClone(value), proto)),
    );
    const next = stage(initial.value, [{ ...sequence, name: "invalid", entries: rows } as IAutoMovieSequence], 3);
    assert.ok(!next.success);
    assert.deepEqual(next.errors.map(({ kind, segments }) => [kind, segments]),
      rows.map((_, i) => ["unsupported", [0, "entries", i]]));
    const seqKey = [...initial.value.roots.keys()][0]!;
    assert.equal(next.value.roots.get(seqKey), initial.value.roots.get(seqKey));
    assert.deepEqual(
      next.value.admissions.get(seqKey)?.map(({ kind, segments }) => [kind, segments]),
      rows.map((_, i) => ["unsupported", [0, "entries", i]]),
    );
  }
});

test("a nested row has the same name and tag in its scope, fields and duplicate findings", () => {
  let names = 0;
  let tags = 0;
  const first = {
    get type() { return ++tags === 1 ? "place" : "reference"; },
    get id() { return ++names === 1 ? "gate" : "other"; },
  };
  const yard = {
    type: "environment", id: "yard", entries: [first, { type: "place", id: "gate" }],
  } as unknown as IAutoMovieEnvironmentDeclaration;
  const taken = stage(emptyForest(DECLARATION_KINDS, 1), [yard], 2);
  assert.ok(!taken.success);
  assert.deepEqual(taken.errors.map(({ kind, path }) => [kind, path]), [["duplicate", "$[0].entries[1].id"]]);
  assert.deepEqual([names, tags], [1, 1]);
  const root = [...taken.value.roots.values()][0]!;
  const entries = root.node.data.entries as readonly object[];
  assert.deepEqual(entries[0], { type: "place", id: "gate" });
  assert.deepEqual(root.scopes.get(entries[0]!)?.at(-1), entries[0]);
});

test("a row without an id or a kind is told and left out by itself", (): void => {
  const yard = {
    type: "environment", id: "yard", location, entries: [{ type: "place" }, { type: "place", id: "stop" }, { id: "gate" }],
  } as object as IAutoMovieEnvironmentDeclaration;
  const taken: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [yard], 2);
  assert.ok(!taken.success);
  assert.deepEqual(taken.errors.map(({ kind, path }) => [kind, path]), [["range", "$[0].entries[0].id"], ["range", "$[0].entries[2].type"]]);
  const entries = [...taken.value.roots.values()][0]!.node.data.entries as readonly { readonly id: string }[];
  assert.deepEqual(entries.map(({ id }) => id), ["stop"]);
});

test("a moved line is an edit, and the fields keep their objects", (): void => {
  const first: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [sequence], 2);
  assert.ok(first.success);
  const moved: ReturnType<typeof stage> = stage(first.value, [{ ...sequence, location: { ...location, line: 8 } }], 3);
  assert.ok(moved.success);
  assert.notEqual(moved.value, first.value);
  const [before, after]: readonly IMember[] = [first.value, moved.value].map((forest) => [...forest.roots.values()][0]!.node);
  assert.equal(after!.sources[0]!.line, 8);
  for (const [name, field] of before!.fields) assert.equal(after!.fields.get(name), field);
});

test("edits and a replacement of everything give the same order of roots and children", (): void => {
  function scene(id: string): IAutoMovieScene {
    return {
      type: "scene", id, name: null, location, environment: null, staging: { ...stillBall("act"), location },
    };
  }
  const east: IAutoMovieScene = scene("east/1");
  const west: IAutoMovieScene = scene("west");
  const start: ReturnType<typeof stage> = stage(emptyForest(DECLARATION_KINDS, 1), [east, west, sequence], 2);
  assert.ok(start.success);
  const next: IAutoMovieScene = { ...east, name: "East" };
  const last: IAutoMovieScene = scene("third");
  const edited: ReturnType<typeof stage> = stage(start.value, { update: [next], remove: [sequence], add: [last] }, 3);
  assert.ok(edited.success);
  assert.equal(stage(edited.value, [next, west, last], 4).value, edited.value);
  const [before, after]: readonly (IMember | undefined)[] = [start.value, edited.value]
    .map((forest) => forest.collections.get(collectionKey("staging", [east]))?.members.get("act"));
  assert.equal(after?.fields.get("bodies"), before?.fields.get("bodies"));
  assert.equal(edited.value.collections.get(collectionKey("staging", [west]))?.members.size, 1);
});

test("fast unchanged root matching distinguishes -0 from +0, detects moved locations and re-reports dirty roots", (): void => {
  const withZero = (z: number): IAutoMovieSequence => ({
    ...sequence,
    rate: { numerator: z, denominator: 1 },
  });
  const first = stage(emptyForest(DECLARATION_KINDS, 1), [withZero(0)], 2);
  assert.ok(first.success);
  // Cloned identical declaration takes the fast path and returns the exact same forest.
  const repeated = stage(first.value, [withZero(0)], 3);
  assert.ok(repeated.success);
  assert.equal(repeated.value, first.value);
  // Signed zero differs structurally and must advance the forest.
  const negZero = stage(first.value, [withZero(-0)], 4);
  assert.ok(negZero.success);
  assert.notEqual(negZero.value, first.value);
  // Location-only edit must not be short-circuited by fast matching.
  const moved = stage(first.value, [{ ...withZero(0), location: { ...location, line: 9 } }], 5);
  assert.ok(moved.success);
  assert.notEqual(moved.value, first.value);
  // A root that entered with soft findings (`clean === false`) must still re-report them on repeat.
  const dusk = (line: number): object => ({ id: "dusk", lights: [], location: { ...location, line } });
  const dirtyYard = {
    type: "environment", id: "yard", location, entries: [], lightSets: [dusk(2), dusk(3)],
  } as object as IAutoMovieEnvironmentDeclaration;
  const firstDirty = stage(emptyForest(DECLARATION_KINDS, 1), [dirtyYard], 2);
  assert.ok(!firstDirty.success);
  const repeatDirty = stage(firstDirty.value, [dirtyYard], 3);
  assert.ok(!repeatDirty.success);
  assert.equal(repeatDirty.errors[0]!.kind, "duplicate");

  // Mutating caller's submitted `id` after staging must not corrupt lazy `root.content`.
  const mutable: IAutoMovieSequence = { ...sequence, id: "mut" };
  const snap = stage(emptyForest(DECLARATION_KINDS, 1), [mutable], 2);
  assert.ok(snap.success);
  const root = [...snap.value.roots.values()][0]!;
  (mutable as { id: string }).id = "changed-later";
  const snapClean = stage(emptyForest(DECLARATION_KINDS, 1), [{ ...sequence, id: "mut" }], 2);
  assert.equal(root.content, [...snapClean.value.roots.values()][0]!.content);

  // Map entry source positions are canonicalized by sorted key slot:
  // reordering entries with unchanged key->location bindings preserves the forest,
  // while swapping which key sits at each line changes `positions` and updates `locations`.
  const loc10 = { file: "m.ts", line: 10, column: 1 };
  const loc20 = { file: "m.ts", line: 20, column: 1 };
  const locatedA = { value: 1, location: loc10 };
  const locatedB = { value: 2, location: loc20 };
  const map1 = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [{ ...sequence, payload: new Map([[1, locatedA], [2, locatedB]]) } as IAutoMovieSequence],
    2,
  );
  assert.ok(map1.success);
  const mapReordered = stage(
    map1.value,
    [{ ...sequence, payload: new Map([[2, locatedB], [1, locatedA]]) } as IAutoMovieSequence],
    3,
  );
  assert.ok(mapReordered.success);
  assert.equal(mapReordered.value, map1.value);
  const mapSwapped = stage(
    map1.value,
    [
      {
        ...sequence,
        payload: new Map([
          [2, { value: 2, location: loc10 }],
          [1, { value: 1, location: loc20 }],
        ]),
      } as IAutoMovieSequence,
    ],
    4,
  );
  assert.ok(mapSwapped.success);
  assert.notEqual(mapSwapped.value, map1.value);
  const swappedRoot = [...mapSwapped.value.roots.values()][0]!;
  const swappedPayload = (swappedRoot.node.data as { payload: Map<number, object> }).payload;
  assert.equal(swappedRoot.locations.get(swappedPayload.get(1)!)?.line, 20);
  assert.equal(swappedRoot.locations.get(swappedPayload.get(2)!)?.line, 10);

  // A view is what it shows: another offset in other backing bytes keeps the field,
  // while another element or another sign of zero makes a new one.
  const shown = (data: Float64Array): IAutoMovieSequence =>
    ({ ...sequence, data }) as IAutoMovieSequence;
  const f1 = stage(emptyForest(DECLARATION_KINDS, 1), [shown(Float64Array.of(7, 0, 1.5).subarray(1))], 2);
  assert.ok(f1.success);
  const dataOf = ({ roots }: typeof f1.value): unknown => [...roots.values()][0]!.node.fields.get("data");
  for (const [elements, kept] of [[[0, 1.5], true], [[0, 2.5], false], [[-0, 1.5], false]] as const) {
    const view = Float64Array.of(8, 9, ...elements, 10).subarray(2, 4);
    // The second name changes the root, so its fields are compared one by one.
    for (const name of [sequence.name, "renamed"]) {
      const f2 = stage(f1.value, [{ ...shown(view), name }], 3);
      assert.ok(f2.success);
      assert.equal(dataOf(f2.value) === dataOf(f1.value), kept, `${elements.join(", ")} of ${name}`);
      assert.equal(f2.value === f1.value, kept && name === sequence.name);
    }
  }

  // Detached empty typed arrays and ArrayBuffers (even with shadowed `.detached = false`
  // or originating from another realm) must not fast-match attached empty ones.
  const emptyAttached = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [{ ...sequence, data: new Float32Array(0), raw: new ArrayBuffer(0) } as IAutoMovieSequence],
    2,
  );
  assert.ok(emptyAttached.success);
  const detachedView = new Float32Array(new ArrayBuffer(0));
  structuredClone(detachedView.buffer, { transfer: [detachedView.buffer] });
  Object.defineProperty(detachedView.buffer, "detached", { value: false });
  Object.defineProperty(detachedView, "buffer", { value: new ArrayBuffer(0) });
  const withDetachedView = stage(
    emptyAttached.value,
    [{ ...sequence, data: detachedView, raw: new ArrayBuffer(0) } as IAutoMovieSequence],
    3,
  );
  assert.ok(!withDetachedView.success);
  assert.equal(withDetachedView.errors[0]!.kind, "unsupported");
  const detachedBuf = new ArrayBuffer(0);
  structuredClone(detachedBuf, { transfer: [detachedBuf] });
  Object.defineProperty(detachedBuf, "detached", { value: false });
  const withDetachedBuf = stage(
    emptyAttached.value,
    [{ ...sequence, data: new Float32Array(0), raw: detachedBuf } as IAutoMovieSequence],
    4,
  );
  assert.ok(!withDetachedBuf.success);
  assert.equal(withDetachedBuf.errors[0]!.kind, "unsupported");

  // Cross-realm attached ArrayBuffer must be preserved as binary data, not degraded to `{}`.
  const crossBuf = vm.runInNewContext("new Uint8Array([1, 2, 3, 4]).buffer") as ArrayBuffer;
  const crossStaged = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [{ ...sequence, raw: crossBuf } as IAutoMovieSequence],
    5,
  );
  assert.ok(crossStaged.success);
  const storedRaw = (crossStaged.value.roots.values().next().value!.node.data as { raw: unknown }).raw;
  assert.ok(storedRaw instanceof ArrayBuffer);
  assert.deepEqual([...new Uint8Array(storedRaw)], [1, 2, 3, 4]);

  // Item 8: Spoofed `.constructor` on Int8Array([-1]) must not match Uint8Array([255]).
  const u8Stage = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [{ ...sequence, data: new Uint8Array([255]) } as IAutoMovieSequence],
    6,
  );
  assert.ok(u8Stage.success);
  const spoofedI8 = new Int8Array([-1]);
  Object.defineProperty(spoofedI8, "constructor", { value: Uint8Array });
  const i8Stage = stage(
    u8Stage.value,
    [{ ...sequence, data: spoofedI8 } as IAutoMovieSequence],
    7,
  );
  assert.ok(i8Stage.success);
  assert.notEqual(i8Stage.value, u8Stage.value);
  const storedI8 = (i8Stage.value.roots.values().next().value!.node.data as { data: unknown }).data;
  assert.ok(storedI8 instanceof Int8Array);
  assert.equal(storedI8[0], -1);

  // Item 8: Shadowed Map.entries() returning stale values must not trick matchesRoot.
  const baseMap = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [{ ...sequence, m: new Map([["a", 1]]) } as IAutoMovieSequence],
    8,
  );
  assert.ok(baseMap.success);
  const shadowedMap = new Map([["a", 2]]);
  Object.defineProperty(shadowedMap, "entries", {
    value: () => new Map([["a", 1]]).entries(),
  });
  const afterShadowedMap = stage(
    baseMap.value,
    [{ ...sequence, m: shadowedMap } as IAutoMovieSequence],
    9,
  );
  assert.ok(afterShadowedMap.success);
  assert.notEqual(afterShadowedMap.value, baseMap.value);
  assert.equal(
    ((afterShadowedMap.value.roots.values().next().value!.node.data as { m: Map<string, number> }).m).get("a"),
    2,
  );

  // Item 8: Sliced Uint8Array and DataView with shadowed buffer/byteOffset/byteLength preserve true slice bytes.
  const backing = new Uint8Array([10, 20, 30, 40]);
  const sliced = backing.subarray(1, 3);
  Object.defineProperty(sliced, "buffer", { value: new ArrayBuffer(4) });
  Object.defineProperty(sliced, "byteOffset", { value: 0 });
  Object.defineProperty(sliced, "byteLength", { value: 4 });
  const dvSlice = new DataView(backing.buffer, 1, 2);
  Object.defineProperty(dvSlice, "byteOffset", { value: 0 });
  Object.defineProperty(dvSlice, "byteLength", { value: 4 });
  const sliceStaged = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [{ ...sequence, s: sliced, dv: dvSlice } as IAutoMovieSequence],
    10,
  );
  assert.ok(sliceStaged.success);
  const sliceData = sliceStaged.value.roots.values().next().value!.node.data as {
    s: Uint8Array;
    dv: DataView;
  };
  assert.deepEqual([...sliceData.s], [20, 30]);
  assert.equal(sliceData.dv.byteLength, 2);
  assert.equal(sliceData.dv.getUint8(0), 20);
  assert.equal(sliceData.dv.getUint8(1), 30);

  // Item 8: Foreign detached empty DataView is refused without corrupting old forest;
  // foreign Map is normalized; Set is explicitly refused instead of collapsing to `{}`.
  const foreignDetachedDv = vm.runInNewContext(
    "new DataView(new ArrayBuffer(0))",
  ) as DataView;
  structuredClone(foreignDetachedDv.buffer, { transfer: [foreignDetachedDv.buffer] });
  const badDv = stage(
    sliceStaged.value,
    [{ ...sequence, dv: foreignDetachedDv } as IAutoMovieSequence],
    11,
  );
  assert.ok(!badDv.success);
  assert.equal(badDv.errors[0]!.kind, "unsupported");
  const sliceKey = [...sliceStaged.value.roots.keys()][0]!;
  assert.equal(badDv.value.roots.get(sliceKey), sliceStaged.value.roots.get(sliceKey));
  assert.deepEqual(
    badDv.value.admissions.get(sliceKey)?.map(({ kind }) => kind),
    ["unsupported"],
  );

  const foreignMap = vm.runInNewContext("new Map([['k', 7]])") as Map<string, number>;
  const foreignMapStaged = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [{ ...sequence, m: foreignMap } as IAutoMovieSequence],
    12,
  );
  assert.ok(foreignMapStaged.success);
  const savedForeignMap = (foreignMapStaged.value.roots.values().next().value!.node.data as { m: unknown }).m;
  assert.ok(savedForeignMap instanceof Map);
  assert.equal(savedForeignMap.get("k"), 7);

  const refusedSet = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [{ ...sequence, s: new Set([1, 2]) } as IAutoMovieSequence],
    13,
  );
  assert.ok(!refusedSet.success);
  assert.equal(refusedSet.errors[0]!.kind, "unsupported");

  // Sparse hole vs explicit undefined differ in matchesRoot / stage.
  // eslint-disable-next-line no-sparse-arrays
  const sparse = [1, , 3] as unknown[];
  const explicitUndef = [1, undefined, 3];
  const sp1 = stage(emptyForest(DECLARATION_KINDS, 1), [{ ...sequence, arr: sparse } as IAutoMovieSequence], 14);
  const sp2 = stage(sp1.value, [{ ...sequence, arr: explicitUndef } as IAutoMovieSequence], 15);
  assert.ok(sp1.success && sp2.success);
  assert.notEqual(sp2.value, sp1.value);
});

test.each([8, 16, 65])("replacing one of %i models leaves the other names and earlier editions untouched", (count) => {
  const boxes = Array.from({ length: count }, (_, i) => ({ ...box(i + 1), id: "id" + i }));
  const start = emptyForest(DECLARATION_KINDS, 1, types);
  const original = stage(start, boxes, 2).value;
  const key = collectionKey("model");
  const members = original.collections.get(key)!;
  const digest = digestIds(members);
  const ids = boxes.map(({ id }) => id);
  let visits = 0;
  let lookups = 0;
  function countReads<T>(index: ReadonlyMap<string, T>): void {
    const get = index.get.bind(index);
    const has = index.has.bind(index);
    Object.defineProperty(index, "get", { value(name: string) { ++lookups; return get(name); } });
    Object.defineProperty(index, "has", { value(name: string) { ++lookups; return has(name); } });
    for (const method of ["entries", "keys", "values", Symbol.iterator] as const) {
      const iterate = index[method].bind(index);
      Object.defineProperty(index, method, { *value() {
        for (const item of iterate()) {
          ++visits;
          yield item;
        }
      } });
    }
  }
  countReads(original.roots);
  countReads(original.collections);
  countReads(members.members);
  const changed = { ...box(1000), id: "id0" };
  const next = stage(original, { update: [changed] }, 3);
  assert.ok(next.success);
  const work = { visits, lookups };
  const group = next.value.collections.get(key)!;
  assert.equal(digestIds(group), digest);
  assert.deepEqual([...group.members.keys()], ids);
  assert.equal(group.members.get("id1"), members.members.get("id1"));
  assert.deepEqual(group.members.get("id0")!.data, changed);
  assert.deepEqual(members.members.get("id0")!.data, boxes[0]);
  assert.equal(stage(next.value, { update: [changed] }, 4).value, next.value);
  const last = { ...box(2000), id: ids.at(-1)! };
  const batch = stage(next.value, { update: [boxes[0]!, last] }, 5).value;
  const current = [...boxes.slice(0, -1), last];
  const fresh = stage(start, current, 6).value;
  assert.deepEqual([...batch.roots.values()].map(({ node }) => node.data), current);
  assert.equal(batch.bytes, fresh.bytes);
  assert.deepEqual([...batch.collections.get(key)!.members.values()].map(({ data }) => data), current);
  const dropped = stage(batch, { remove: [{ type: "model", id: "id1" }] }, 7).value;
  assert.equal(dropped.collections.get(key)!.members.has("id1"), false);
  const reordered = stage(dropped, current.slice().reverse(), 8).value;
  assert.deepEqual([...reordered.collections.get(key)!.members.keys()], ids.slice().reverse());
  assert.deepEqual(group.members.get("id0")!.data, changed);
  assert.deepEqual(members.members.get(last.id)!.data, boxes.at(-1));
  assert.equal(work.visits, 0, JSON.stringify(work));
  assert.ok(work.lookups <= 8, JSON.stringify(work));
});

test.each([32, 64])("incremental edit bounds visits across roots, collections and members for %i models, same-kind growth, children and rejected edits", (count): void => {
  const envs: IAutoMovieEnvironmentDeclaration[] = Array.from({ length: count }, (_, i) => ({
    type: "environment" as const,
    id: `env-${i}`,
    entries: [],
  }));
  const sameKind: IAutoMovieSequence[] = Array.from({ length: count }, (_, i) => ({
    ...sequence,
    id: `seq-${i}`,
    name: `n-${i}`,
  }));
  const sceneA: IAutoMovieScene = {
    type: "scene",
    id: "scene-a",
    name: null,
    location,
    environment: null,
    staging: { ...stillBall("act-a"), location },
  };
  const base = stage(emptyForest(DECLARATION_KINDS, 1), [...envs, ...sameKind, sceneA], 2);
  assert.ok(base.success);

  let rootEntriesVisited: number = 0;
  let collectionEntriesVisited: number = 0;
  let memberEntriesVisited: number = 0;
  const countMap = <K, V>(
    inner: ReadonlyMap<K, V>,
    onVisit: () => void,
  ): ReadonlyMap<K, V> => {
    function* wrap<T>(it: IterableIterator<T>): IterableIterator<T> {
      for (const item of it) {
        onVisit();
        yield item;
      }
    }
    return {
      get size() { return inner.size; },
      has: (k) => inner.has(k),
      get: (k) => inner.get(k),
      entries: () => wrap(inner.entries()),
      keys: () => wrap(inner.keys()),
      values: () => wrap(inner.values()),
      [Symbol.iterator]: () => wrap(inner[Symbol.iterator]()),
      forEach: (cb, thisArg) => {
        for (const [k, v] of inner) {
          onVisit();
          cb.call(thisArg, v, k, inner);
        }
      },
    };
  };

  const seqKey = collectionKey("sequence");
  const envKey = collectionKey("environment");
  const watchedCollections = new Map(base.value.collections);
  const baseSeqGroup = base.value.collections.get(seqKey)!;
  watchedCollections.set(seqKey, {
    ...baseSeqGroup,
    members: countMap(baseSeqGroup.members, () => { ++memberEntriesVisited; }),
  });
  const watchedForest: IForest = {
    ...base.value,
    roots: countMap(base.value.roots, () => { ++rootEntriesVisited; }),
    collections: countMap(watchedCollections, () => { ++collectionEntriesVisited; }),
  };

  // 1. No-op update visits 0 entries across roots, collections, and members, returning exact prior forest.
  const noop = stage(watchedForest, { update: [{ ...sameKind[0]! }] }, 3);
  assert.ok(noop.success);
  assert.equal(noop.value, watchedForest);
  assert.deepEqual([rootEntriesVisited, collectionEntriesVisited, memberEntriesVisited], [0, 0, 0]);

  // 2. Rejected edit visits 0 entries across all three maps and returns exact prior forest + finding.
  const rejected = stage(watchedForest, { update: [{ ...sequence, id: "missing-seq" }] }, 3);
  assert.ok(!rejected.success);
  assert.equal(rejected.value, watchedForest);
  assert.equal(rejected.errors[0]!.kind, "reference");
  assert.deepEqual([rootEntriesVisited, collectionEntriesVisited, memberEntriesVisited], [0, 0, 0]);

  // 3. Single same-kind update copies roots once, collections once, and affected sequence members once
  // (zero extra rescans of roots or untouched environment collection).
  const seq0Edited: IAutoMovieSequence = { ...sameKind[0]!, name: "n-0-edited" };
  const updated = stage(watchedForest, { update: [seq0Edited] }, 3);
  const fresh = stage(emptyForest(DECLARATION_KINDS, 1), [...envs, seq0Edited, ...sameKind.slice(1), sceneA], 3);
  assert.ok(updated.success && fresh.success);
  assert.deepEqual(
    [rootEntriesVisited, collectionEntriesVisited, memberEntriesVisited],
    [base.value.roots.size, watchedCollections.size, count],
  );
  assert.equal(updated.value.bytes, fresh.value.bytes);
  assert.equal(updated.value.revision, base.value.revision + 1);
  assert.deepEqual(updated.value.changedAt, [3, 2, 2]);
  assert.equal(updated.value.collections.get(envKey), watchedCollections.get(envKey));
  assert.deepEqual(
    [...updated.value.collections.get(seqKey)!.members.keys()],
    sameKind.map((s) => s.id),
  );

  // 4. Child change + mixed add/remove/rejected edit preserves exact nested members, order, positions, durability and findings.
  const sceneAEdited: IAutoMovieScene = {
    ...sceneA,
    staging: { ...stillBall("act-b"), location: { ...location, line: 5 } },
  };
  const seqExtra: IAutoMovieSequence = { ...sequence, id: "seq-extra", name: "extra" };
  const mixed = stage(
    updated.value,
    {
      add: [seqExtra],
      update: [sceneAEdited, { ...sequence, id: "unknown-id" }],
      remove: [{ type: "sequence", id: "seq-1" }],
    },
    4,
  );
  const freshMixed = stage(
    emptyForest(DECLARATION_KINDS, 1),
    [...envs, seq0Edited, ...sameKind.slice(2), sceneAEdited, seqExtra],
    4,
  );
  assert.ok(!mixed.success && freshMixed.success);
  assert.deepEqual(mixed.errors.map((e) => e.kind), ["reference"]);
  assert.equal(mixed.value.bytes, freshMixed.value.bytes);
  assert.deepEqual(
    [...mixed.value.collections.get(collectionKey("staging", [sceneAEdited]))!.members.keys()],
    ["act-b"],
  );
  assert.deepEqual(
    mixed.value.collections.get(collectionKey("staging", [sceneAEdited]))!.members.get("act-b")?.sources.map((s) => s.line),
    [1, 5],
  );
  assert.equal(
    mixed.value.roots.get("5:scene:scene-a")!.positions,
    freshMixed.value.roots.get("5:scene:scene-a")!.positions,
  );
});

test.each([8, 16])("changing one refusal among %i keeps the other diagnostics and the accepted roots", (count) => {
  const rows = Array.from({ length: count }, (_, i) => ({ ...sequence, id: "seq-" + i }));
  const accepted = stage(emptyForest(DECLARATION_KINDS, 1), rows, 2);
  assert.ok(accepted.success);
  const refused = stage(accepted.value, {
    update: rows.map((row) => ({ ...row, first: Symbol("bad") })),
  }, 3);
  assert.ok(!refused.success);
  const before = refused.value;
  assert.equal(before.admissions.size, count);
  const names = [...before.roots.keys()];
  const key = names[0]!;
  const previous = before.admissions.get(key)!;
  let visits = 0;
  let reads = 0;
  const get = before.admissions.get.bind(before.admissions);
  Object.defineProperty(before.admissions, "get", {
    value(name: string) { ++reads; return get(name); },
  });
  for (const method of ["entries", "keys", "values", Symbol.iterator] as const) {
    const iterate = before.admissions[method].bind(before.admissions);
    Object.defineProperty(before.admissions, method, { *value() {
      for (const item of iterate()) {
        ++visits;
        yield item;
      }
    } });
  }
  const bad = { ...rows[0]!, second: Symbol("bad") };
  const changed = stage(before, { update: [bad] }, 4);
  assert.ok(!changed.success);
  const next = changed.value;
  assert.equal(next.roots, accepted.value.roots);
  assert.equal(next.revision, accepted.value.revision);
  assert.equal(next.changedAt, accepted.value.changedAt);
  assert.deepEqual(next.admissions.get(key), changed.errors);
  assert.notDeepEqual(next.admissions.get(key), previous);
  assert.equal(visits, 0);
  assert.ok(reads <= 1);
  assert.deepEqual([...next.admissions.keys()], names);
  for (const name of names.slice(1)) assert.equal(next.admissions.get(name), get(name));
  assert.equal(get(key), previous);
  assert.equal(stage(next, { update: [bad] }, 5).value, next);
  const repaired = stage(next, { update: [rows[0]!] }, 6);
  assert.ok(repaired.success);
  assert.equal(repaired.value.roots, next.roots);
  assert.deepEqual([...repaired.value.admissions.keys()], names.slice(1));
  assert.equal(next.admissions.size, count);
  const replaced = stage(next, rows, 7);
  assert.ok(replaced.success);
  assert.equal(replaced.value.admissions.size, 0);
  assert.equal(replaced.value.revision, next.revision);
});

test("rejected edit with invalid symbol preserves prior revision while attaching admission findings until repaired", (): void => {
  const accepted = stage(emptyForest(DECLARATION_KINDS, 1), [sequence], 2);
  assert.ok(accepted.success);
  const rev1: number = accepted.value.revision;
  assert.equal(rev1, 1);
  const seqKey: string = [...accepted.value.roots.keys()][0]!;

  // Invalid symbol update retains prior root AND prior revision while attaching the admission finding.
  const invalidSymbol = {
    ...sequence,
    name: "broken",
    extra: Symbol("invalid"),
  } as unknown as IAutoMovieSequence;
  const badUpdate = stage(accepted.value, { update: [invalidSymbol] }, 3);
  assert.equal(badUpdate.success, false);
  assert.deepEqual(badUpdate.errors.map(({ kind }) => kind), ["unsupported"]);
  assert.equal(badUpdate.value.revision, rev1);
  assert.equal(badUpdate.value.changedAt, accepted.value.changedAt);
  assert.equal(badUpdate.value.roots.get(seqKey), accepted.value.roots.get(seqKey));
  assert.deepEqual(
    badUpdate.value.admissions.get(seqKey)?.map(({ kind }) => kind),
    ["unsupported"],
  );

  // Identical-byte clean repair clears the admission finding without advancing accepted revision or changedAt.
  const repairedSame = stage(badUpdate.value, { update: [sequence] }, 4);
  assert.ok(repairedSame.success);
  assert.notEqual(repairedSame.value, badUpdate.value);
  assert.equal(repairedSame.value.revision, rev1);
  assert.equal(repairedSame.value.changedAt, accepted.value.changedAt);
  assert.equal(repairedSame.value.admissions.size, 0);

  // Subsequent accepted edit advances revision strictly above rev1.
  const acceptedNext = stage(badUpdate.value, { update: [{ ...sequence, name: "next" }] }, 5);
  assert.ok(acceptedNext.success);
  assert.equal(acceptedNext.value.revision, rev1 + 1);
  assert.equal(acceptedNext.value.admissions.size, 0);
});

test("refused edits retain diagnostic bytes exactly once until repair or removal", () => {
  const initial = stage(emptyForest(DECLARATION_KINDS, 1), [sequence], 2);
  assert.ok(initial.success);
  const key = [...initial.value.roots.keys()][0]!;
  const bad = { ...sequence, payload: { build: () => 1 } };
  const failed = stage(initial.value, { update: [bad] }, 3);
  assert.ok(!failed.success);
  const forest = failed.value;
  assert.equal(forest.roots.get(key), initial.value.roots.get(key));
  assert.deepEqual(forest.admissions.get(key)?.map(({ kind, segments }) => [kind, segments]),
    [["function", ["update", 0, "payload", "build"]]]);
  assert.ok(forest.bytes > initial.value.bytes);
  const repeated = stage(forest, { update: [bad] }, 4);
  assert.ok(!repeated.success);
  assert.equal(repeated.value.bytes, forest.bytes);
  const repaired = stage(repeated.value, { update: [sequence] }, 5);
  assert.ok(repaired.success);
  assert.equal(repaired.value.admissions.size, 0);
  assert.equal(repaired.value.bytes, initial.value.bytes);
  const removed = stage(forest, { remove: [{ type: "sequence", id: sequence.id }] }, 6);
  assert.ok(removed.success);
  assert.equal(removed.value.bytes, emptyForest(DECLARATION_KINDS, 7).bytes);
  assert.equal(removed.value.admissions.size, 0);
  assert.equal(forest.admissions.size, 1);
});
