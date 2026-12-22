import { AutoMovieGeometryMeshCrossingQuery as Crossing } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { emitHumanHairCards } from "./emitHumanHairCards";
import { prepareHumanHairCards } from "./prepareHumanHairCards";
import { widenHumanHair } from "./widenHumanHair";

/** A fold 10 mm to the side, clear of an 18 mm strip until it widens. */
const FOLD: IAutoMovieMesh = {
  positions: [-0.01, -0.01, 0.01, 0.01, -0.01, 0.01, 0, 0.04, 0.01],
  indices: [0, 1, 2],
  normals: null, uvs: null, skin: null,
};

function widen(mesh: IAutoMovieMesh, amount: number): IAutoMovieMesh {
  const delta: Float32Array = widenHumanHair(mesh);
  return { ...mesh, positions: mesh.positions.map((x, i) => x + amount * delta[i]!) };
}

test("a card clears a neighbouring fold throughout its camera width range", (): void => {
  const guide: IHumanHairStrands = {
    points: Float64Array.of(0, 0.001, 0, 0, 0.01, 0, 0, 0.02, 0),
    starts: Uint32Array.of(0, 3),
    normals: Float64Array.of(1, 0, 0),
  };
  const head: Crossing = Crossing.prepare(FOLD);
  const bare: IAutoMovieMesh = emitHumanHairCards(guide, 0.018);
  assert.ok(!head.crosses(bare));
  assert.ok(head.crosses(widen(bare, 1)));
  const create: () => IAutoMovieMesh = prepareHumanHairCards(guide, 0.018, null, FOLD);
  const card: IAutoMovieMesh = create();
  assert.deepEqual(create(), card);
  assert.deepEqual(card.indices, bare.indices);
  for (const width of [0, 0.5, 1]) {
    const mesh: IAutoMovieMesh = widen(card, width);
    assert.ok(!head.crosses(mesh));
    const rounded: IAutoMovieMesh = {
      ...mesh,
      positions: mesh.positions.map((value: number): number => Math.fround(value)),
    };
    assert.ok(!head.crosses(rounded));
    for (let i: number = 0; i < mesh.positions.length; i += 6) {
      assert.ok(mesh.positions[i + 2]! > 0);
      assert.equal(mesh.positions[i + 2]!, -mesh.positions[i + 5]!);
    }
  }
});

test("a card is fitted alike alone and among thousands of strips", (): void => {
  const points: number[] = [0, 0.001, 0, 0, 0.01, 0, 0, 0.02, 0];
  /** The same guide, repeated. */
  function repeat(count: number): IHumanHairStrands {
    return {
      points: Float64Array.from({ length: 9 * count }, (_: unknown, i: number): number => points[i % 9]!),
      starts: Uint32Array.from({ length: count + 1 }, (_: unknown, i: number): number => 3 * i),
      normals: Float64Array.from({ length: 3 * count }, (_: unknown, i: number): number => i % 3 === 0 ? 1 : 0),
    };
  }
  const alone: number[] = prepareHumanHairCards(repeat(1), 0.018, null, FOLD)().positions;
  assert.notDeepEqual(alone, emitHumanHairCards(repeat(1), 0.018, null, true).positions);
  const many: number[] = prepareHumanHairCards(repeat(1500), 0.018, null, FOLD)().positions;
  assert.equal(many.length, 1500 * alone.length);
  assert.ok(many.every((value: number, i: number): boolean => value === alone[i % alone.length]));
});

test("shrinking a grazing root row preserves full width on a clear following row", (): void => {
  // A small fold grazes row 0 at y = 0.001 while staying below the diagonal to row 1 at y = 0.02.
  const lowFold: IAutoMovieMesh = {
    positions: [-0.01, -0.005, 0.004, 0.01, -0.005, 0.004, 0, 0.002, 0.004],
    indices: [0, 1, 2],
    normals: null, uvs: null, skin: null,
  };
  const guide: IHumanHairStrands = {
    points: Float64Array.of(0, 0.001, 0, 0, 0.02, 0, 0, 0.04, 0),
    starts: Uint32Array.of(0, 3),
    normals: Float64Array.of(1, 0, 0),
  };
  const head: Crossing = Crossing.prepare(lowFold);
  const bare: IAutoMovieMesh = emitHumanHairCards(guide, 0.018, null, true);
  const card: IAutoMovieMesh = prepareHumanHairCards(guide, 0.018, null, lowFold)();
  const widthOf = (mesh: IAutoMovieMesh, row: number): number => Math.hypot(
    mesh.positions[6 * row + 3]! - mesh.positions[6 * row]!,
    mesh.positions[6 * row + 4]! - mesh.positions[6 * row + 1]!,
    mesh.positions[6 * row + 5]! - mesh.positions[6 * row + 2]!,
  );
  assert.ok(widthOf(card, 0) < widthOf(bare, 0));
  assert.ok(Math.abs(widthOf(card, 1) - widthOf(bare, 1)) < 1e-12);
  assert.ok(!head.crosses(widen(card, 1)));
});
