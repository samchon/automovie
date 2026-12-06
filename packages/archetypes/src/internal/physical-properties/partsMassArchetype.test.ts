import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { partsMassArchetype } from "./partsMassArchetype";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UNIT: IAutoMoviePrimitiveShape = { type: "box", width: 1, height: 1, depth: 1 };

test("divides overflowing or subnormal relative weights in proportion", (): void => {
  const twin: IAutoMovieModelPart[] = [part("a", UNIT, ORIGIN), part("b", UNIT, { x: 2, y: 0, z: 0 })];
  assert.deepEqual(partsMassArchetype(twin, 8, { a: Number.MAX_VALUE, b: Number.MAX_VALUE }), { a: 4, b: 4 });
  assert.deepEqual(partsMassArchetype(twin, 2, {}, { a: Number.MIN_VALUE, b: 2 * Number.MIN_VALUE }), {
    a: 2 / 3,
    b: 4 / 3,
  });
});

test("rounds each scalar part mass once from its exact share", (): void => {
  // At M = 2^-600 the share-1 cube's 2^-1200 rounds to zero; a 3 : 2^475 share
  // gives 3 * 2^-1075, which rounds to 2 MIN_VALUE.
  const length: number = 2 ** 300;
  for (const mass of [2 ** -600, 1]) {
    const wide = [part("a", UNIT, ORIGIN), part("b", cube(length), { x: length, y: 0, z: 0 })];
    const shared = partsMassArchetype(wide, mass, {}, { a: 2 ** 600, b: 1 });
    assert.equal(shared.a, mass);
    assert.equal(shared.b, mass === 1 ? 2 ** -600 : 0);
    const rounded = partsMassArchetype([part("a", UNIT, ORIGIN), part("b", cube(2 ** 237), ORIGIN)], mass, {}, {
      a: 2 ** 475,
      b: 3,
    });
    assert.equal(rounded.b, mass === 1 ? 3 * 2 ** -475 : 2 * Number.MIN_VALUE);
  }
});

test("refuses an inexact subnormal implicit weight and keeps exact or authored-zero ones", (): void => {
  for (const factor of [1, 3])
    assert.throws(() => partsMassArchetype(distant(factor), 1, { b: 0.5 }), /Part b.*positive local volume-density product/su);
  for (const [factor, relative] of [
    [1, 1],
    [2, 0.5],
  ] satisfies [number, number][])
    assert.equal(partsMassArchetype(distant(factor), 1, { b: relative }).b, Number.MIN_VALUE);
  assert.equal(partsMassArchetype(distant(1), 1, { b: 0.5 }, { b: 0 }).b, 0);
});

test("allocates by volume, then by relative density, then by explicit share", (): void => {
  // A 1 m^3 block and a 2 m^3 slab carry 3 kg in proportion to their weights.
  const block: IAutoMovieModelPart = part("block", UNIT, ORIGIN);
  const slab: IAutoMovieModelPart = part("slab", { type: "box", width: 1, height: 1, depth: 2 }, { x: 2, y: 0, z: 0 });
  const plane: IAutoMovieModelPart = {
    ...part("plane", UNIT, ORIGIN),
    geometry: { type: "primitive", shape: { type: "plane", width: 4, depth: 4 } },
  };
  for (const [parts, densities, shares, masses] of [
    [[block, slab], {}, {}, { block: 1, slab: 2 }],
    [[block, slab], { slab: 0.5 }, {}, { block: 1.5, slab: 1.5 }],
    [[block, slab], {}, { block: 3, slab: 1 }, { block: 2.25, slab: 0.75 }],
    [[block, slab, plane], {}, {}, { block: 1, slab: 2, plane: 0 }],
  ] satisfies [IAutoMovieModelPart[], Record<string, number>, Record<string, number>, Record<string, number>][]) {
    const actual: Record<string, number> = partsMassArchetype(parts, 3, densities, shares);
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(masses).sort());
    for (const [id, expected] of Object.entries(masses))
      assert.ok(Math.abs(actual[id]! - expected) <= 1e-12, id);
  }
  assert.deepEqual(partsMassArchetype([plane], 3), { plane: 0 });
  assert.deepEqual(partsMassArchetype([], 3), {});
  assert.throws(() => partsMassArchetype([block], 3, {}, { block: 0 }), /positive solid volume or mass share/u);
  assert.throws(() => partsMassArchetype([plane], 0), /positive total mass/u);
});

function cube(side: number): IAutoMoviePrimitiveShape {
  return { type: "box", width: side, height: side, depth: side };
}

/**
 * A unit cube and a far subnormal-volume box whose implicit weight is exact
 * only for some densities.
 */
function distant(factor: number): IAutoMovieModelPart[] {
  const side: number = 2 ** -358;
  return [
    part("a", UNIT, ORIGIN),
    part("b", { type: "box", width: factor * side, height: side, depth: side }, { x: 2 ** 1023, y: 0, z: 0 }),
  ];
}

function part(id: string, shape: IAutoMoviePrimitiveShape, at: IAutoMovieVector3): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: AutoMovieArchetypeFrame.upright(at),
  };
}
