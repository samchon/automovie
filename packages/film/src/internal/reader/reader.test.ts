import type { IAutoMovieCompilerQueryContext, IAutoMovieSequence } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pushPosition } from "../camera/pushPosition";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { ProductionReader } from "./ProductionReader";
import { gridSamples } from "./gridSamples";
import { readBatch } from "./readBatch";

test("batch reads evaluate each instant once and own duplicate buffers and findings", (): void => {
  const calls: number[] = [];
  const samples = readBatch([1, -1, 1, -1, 0, -0], (second: number) => {
    calls.push(second);
    return { pixels: new Uint8Array([Math.max(0, second)]), errors: second < 0 ? [second] : [] };
  });
  assert.deepEqual(calls, [1, -1, 0, -0]);
  samples[0]!.pixels[0] = 8;
  samples[1]!.errors.length = 0;
  assert.equal(samples[2]!.pixels[0], 1);
  assert.deepEqual(samples[3]!.errors, [-1]);
});

test("casts from the safe point and never publishes a blocked start", (): void => {
  const from = { x: 0, y: 0, z: 0 };
  const to = { x: 10, y: 0, z: 0 };
  assert.deepEqual(pushPosition(from, to, { type: "hit", obstacle: "wall", safeFraction: 0.2, unsafeFraction: 0.25 }),
    { x: 2, y: 0, z: 0 });
  assert.equal(pushPosition(from, from, { type: "initial-overlap", obstacle: "wall" }), null);
  assert.deepEqual(pushPosition(from, from, { type: "clear" }), from);
});

test("a gap needs no camera and only a closing left limit exists", (): void => {
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film", name: null, type: "sequence", rate: { numerator: 24, denominator: 1 },
    entries: [{ type: "gap", id: "g", frames: 24, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } }],
  };
  const result: ReturnType<typeof layoutEdit> = layoutEdit(sequence, new Map());
  assert.ok(result.success);
  const reader: ProductionReader = new ProductionReader({ edit: result.value, sequence, bindings: new Map() }, new Map(), []);
  assert.equal(reader.performance("g").success, false);
  assert.equal(reader.performance("missing").success, false);
  assert.equal(reader.frame(23).value?.picture.type, "gap");
  assert.equal(reader.frame(24).success, false);
  assert.equal(reader.present(1, "left").success, true);
  assert.equal(reader.present(0, "left").success, false);
  const mix: ReturnType<typeof reader.sound> = reader.sound();
  assert.deepEqual(mix, { success: true, value: { events: [] } });
  assert.notEqual(reader.sound().value, mix.value);
  assert.deepEqual(reader.batch([1, 0, 0.5, 0]), [reader.read(1), reader.read(0), reader.read(0.5), reader.read(0)]);
});

test("keeps the opening sample apart from the encoded grid", (): void => {
  for (const numerator of [24, 30, 60]) {
    const grid = { origin: 0, rate: { numerator, denominator: 1 } };
    assert.equal(gridSamples(grid, [0, 1]).value?.length, numerator);
    assert.deepEqual(gridSamples(grid, [1 / numerator, 2 / numerator]).value, [
      { filmSecond: 1 / numerator, productionSecond: null, origin: { type: "frame", index: 1 } },
    ]);
    assert.deepEqual(gridSamples(grid, [0.001, 0.005]).value, [
      { filmSecond: 0.001, productionSecond: null, origin: { type: "start" } },
    ]);
  }
});
