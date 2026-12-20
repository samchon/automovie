import type { IAutoMovieMotionDefinition, IAutoMovieScene } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IForest } from "./IForest";
import { collectionKey } from "./collectionKey";
import { emptyForest } from "./emptyForest";
import { stage } from "./stage";

const program: IAutoMovieMotionDefinition = {
  type: "program", id: "one", location: { file: "a", line: 1, column: 1 },
  parameters: [], commands: [], outputs: [],
};

test("an invalid batch preserves the accepted forest and reports independent conflicts", () => {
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
});

test("edits and replacement preserve the same lexical and root order", () => {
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
