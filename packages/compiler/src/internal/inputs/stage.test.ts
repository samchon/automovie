import type { IAutoMovieMotionDefinition, IAutoMovieScene, IAutoMovieSuppliedModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { box } from "../test/box";
import type { IForest } from "./IForest";
import { collectionKey } from "./collectionKey";
import { emptyForest } from "./emptyForest";
import { stage } from "./stage";

const program: IAutoMovieMotionDefinition = {
  type: "program", id: "one", location: { file: "a", line: 1, column: 1 },
  parameters: [], commands: [], outputs: [],
};

test("reject declared and supplied models with the same id and locate functions", (): void => {
  const supplied: IAutoMovieSuppliedModel = {
    type: "supplied-model", id: "box", location: { file: "rig.ts", line: 2, column: 1 },
    source: { type: "rig", entity: {
      profile: null, rig: { id: "box", bones: [] }, bodies: [], sites: [], slots: [], effectors: [],
    } },
  };
  const duplicate: ReturnType<typeof stage> = stage(emptyForest(), [box(), supplied]);
  assert.ok(!duplicate.success);
  assert.equal(duplicate.errors[0].kind, "duplicate");
  assert.deepEqual(duplicate.errors[0].sources.map((source) => source.file), ["box.ts", "rig.ts"]);
  const invalid: IAutoMovieMotionDefinition & { payload: { build(): number } } = {
    ...program, payload: { build: (): number => 1 },
  };
  const refused: ReturnType<typeof stage> = stage(emptyForest(), [invalid]);
  assert.ok(!refused.success);
  assert.equal(refused.errors[0].kind, "function");
  assert.deepEqual(refused.errors[0].segments, [0, "payload", "build"]);
});

test("snapshot input buffers and order map keys without mutating the sender", (): void => {
  const bytes: Uint8Array = new Uint8Array([1, 2, 3]);
  const shared: Uint8Array = new Uint8Array(new SharedArrayBuffer(2));
  shared.set([4, 5]);
  const payload: Map<number, Uint8Array> = new Map([[10, bytes], [2, bytes.subarray(1)], [3, shared]]);
  const input: IAutoMovieMotionDefinition & { payload: typeof payload } = { ...program, payload };
  const accepted: ReturnType<typeof stage> = stage(emptyForest(), [input]);
  assert.ok(accepted.success);
  bytes.fill(0);
  shared.fill(0);
  const saved: unknown = accepted.value.roots.values().next().value!.node.data.payload;
  assert.ok(saved instanceof Map);
  assert.deepEqual([...saved.keys()], [2, 3, 10]);
  assert.deepEqual([...payload.keys()], [10, 2, 3]);
  assert.deepEqual(saved.get(2), new Uint8Array([2, 3]));
  assert.equal(saved.get(2).byteOffset, 0);
  assert.equal(saved.get(2).buffer.byteLength, 2);
  assert.deepEqual(saved.get(3), new Uint8Array([4, 5]));
  assert.deepEqual(saved.get(10), new Uint8Array([1, 2, 3]));
});

test.each([
  { keys: [["a", 1], ["a", 1]], kind: "duplicate", index: 1 },
  { keys: [{ id: 1 }, { id: 2 }], kind: "unsupported", index: 0 },
])("refuse $kind map keys at admission", ({ keys, kind, index }): void => {
  const payload: Map<unknown, number> = new Map();
  for (const key of keys) payload.set(key, payload.size);
  const input: IAutoMovieMotionDefinition & { payload: typeof payload } = { ...program, payload };
  const result: ReturnType<typeof stage> = stage(emptyForest(), [input]);
  assert.ok(!result.success);
  assert.equal(result.errors[0].kind, kind);
  assert.deepEqual(result.errors[0].segments, [0, "payload", index]);
  assert.deepEqual(result.errors[0].sources, [program.location]);
});

test("an invalid batch preserves the accepted forest and reports independent conflicts", (): void => {
  const batch: ReturnType<typeof stage> = stage(emptyForest(), [program]);
  assert.ok(batch.success);
  const original: IForest = batch.value;
  const rejected: ReturnType<typeof stage> = stage(original, {
    add: [{ ...program, location: { ...program.location, line: 2 } }],
    update: [{ ...program, id: "unknown" }],
    remove: [program],
  });
  assert.ok(!rejected.success);
  assert.deepEqual(rejected.errors.map((e) => e.kind), ["duplicate", "reference", "duplicate"]);
  assert.deepEqual(rejected.errors[0].sources.map((source) => source.line), [1, 2]);
  assert.equal(stage(original, {}).value, original);
  assert.equal(stage(original, [program]).value, original);
  assert.equal(stage(original, []).value?.roots.size, 0);
  const misplaced: ReturnType<typeof stage> = stage(original, {
    update: [{ ...program, location: { file: "bad", line: 0, column: 1 } }],
  });
  assert.ok(!misplaced.success);
  assert.equal(misplaced.errors[0].path, "$.update[0].location");
  assert.equal(stage(original, [program]).value, original);
});

test("edits and replacement preserve the same lexical and root order", (): void => {
  function scene(id: string): IAutoMovieScene {
    return {
      type: "scene", id, name: null, location: program.location,
      performance: { type: "performance", id: "act", performers: [], location: program.location },
    };
  }
  const east: IAutoMovieScene = scene("east/1");
  const west: IAutoMovieScene = scene("west");
  const start: ReturnType<typeof stage> = stage(emptyForest(), [east, west, program]);
  assert.ok(start.success);
  const next: IAutoMovieScene = { ...east, name: "East" };
  const last: IAutoMovieScene = scene("third");
  const edited: ReturnType<typeof stage> = stage(start.value, { update: [next], remove: [program], add: [last] });
  assert.ok(edited.success);
  assert.equal(stage(edited.value, [next, west, last]).value, edited.value);
  assert.equal(edited.value.collections.get(collectionKey("performance", [east]))?.members.get("act")?.revised, 1);
  assert.equal(edited.value.collections.get(collectionKey("performance", [west]))?.members.size, 1);
});
