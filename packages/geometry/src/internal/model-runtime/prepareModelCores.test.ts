import type { IAutoMovieModelPart, IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelRecord } from "./IModelRecord";
import { prepareModelCores } from "./prepareModelCores";

const shape = { type: "box", width: 1, height: 1, depth: 1 } as const;
const record: IModelRecord = assembleTestModel({
  id: "pair",
  name: "Pair",
  family: "pair",
  stands: false,
  dimensions: {},
  provenance: { models: {}, units: {}, bands: {}, figures: {} },
  parts: [{ id: "base", shape }, { id: "side", shape }],
  connections: [
    { parent: { part: null }, child: { part: "base" } },
    { parent: { part: null, offset: { x: 2 } }, child: { part: "side" } },
  ],
  joints: [],
  sites: [],
  materials: [],
  images: [],
  fragments: [],
  lines: [],
  physics: { mass: 1, material: "steel" },
});
const side: IAutoMovieModelPart = record.model.parts[1]!;

/** The side turned by a quarter about Z where it stands, `y` metres higher. */
const raised = (y: number): IAutoMovieModelPart => ({
  ...side,
  transform: {
    translation: { x: 2, y, z: 0 },
    rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    scale: { x: 1, y: 1, z: 1 },
  },
});

test("a still and a moving read share the solids of a part, and only the place differs", (): void => {
  let reads = 0;
  const coresOf = prepareModelCores({
    model: record.model,
    solids: {
      get side(): readonly IAutoMoviePhysicalShape[] {
        ++reads;
        return record.solids.side!;
      },
    },
  });
  const still = coresOf(1, side);
  assert.equal(still.length, 1);
  assert.deepEqual([...still[0]!.place], [0, 0, 0, 0, 0, 0, 1]);
  for (const y of [3, 5, 3]) {
    const [moved] = coresOf(1, raised(y));
    // The separate preparation of each question would give another core each time.
    assert.equal(moved!.core, still[0]!.core);
    // The turn takes the resting middle (2, 0, 0) to (0, 2, 0), so (2, y - 2, 0) is left to move.
    const wanted = [2, y - 2, 0, 0, 0, Math.SQRT1_2, Math.SQRT1_2];
    // Eight roundings of lengths up to 5 m.
    const rounding = 8 * 5 * Number.EPSILON;
    assert.ok(moved!.place.every((value, i) => Math.abs(value - wanted[i]!) <= rounding), `${moved!.place}`);
  }
  assert.equal(coresOf(1, side)[0]!.core, still[0]!.core);
  assert.equal(reads, 1);
  assert.deepEqual(coresOf(0, record.model.parts[0]!), []);
});

test("solids that a pose gives are prepared once for each array, and their return equals a fresh read", (): void => {
  const coresOf = prepareModelCores(record);
  const grown = (radius: number): readonly IAutoMoviePhysicalShape[] => [{
    kind: "sphere", id: "side", material: "steel", radius,
    transform: { position: { x: 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }];
  const [small, large] = [grown(0.5), grown(1)];
  const first = coresOf(1, side);
  const seen = [small, large].map((shapes) => coresOf(1, side, shapes)[0]!);
  assert.notEqual(seen[0]!.core, seen[1]!.core);
  for (const [i, shapes] of [small, large, small].entries()) {
    const [again] = coresOf(1, raised(3), shapes);
    assert.equal(again!.core, seen[i % 2]!.core);
    assert.deepEqual([again], prepareModelCores(record)(1, raised(3), shapes));
  }
  assert.equal(coresOf(1, side)[0]!.core, first[0]!.core);
});
