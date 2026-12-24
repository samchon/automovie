import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_HAIR_STRIP_COLUMNS } from "./HUMAN_HAIR_STRIP_COLUMNS";
import type { IHumanHairStrip } from "./IHumanHairStrip";
import { emitHumanHairCards } from "./emitHumanHairCards";
import { meetHumanHairSides } from "./meetHumanHairSides";
import { selectHumanHairStations } from "./selectHumanHairStations";

function strip(rows: number): IHumanHairStrip {
  const count: number = rows * HUMAN_HAIR_STRIP_COLUMNS;
  return {
    rows,
    positions: new Float64Array(3 * count), normals: new Float64Array(3 * count),
    uvs: new Float64Array(2 * count), colors: new Float64Array(3 * count),
  };
}

test("cards share no vertex and use each of theirs", (): void => {
  const { positions, indices } = emitHumanHairCards([strip(2), strip(4)]);
  assert.equal(positions.length, 3 * 6 * HUMAN_HAIR_STRIP_COLUMNS);
  assert.equal(indices!.length, 12 * (HUMAN_HAIR_STRIP_COLUMNS - 1) * (1 + 3));
  assert.equal(new Set(indices!).size, positions.length / 3);
  const second: number = 2 * HUMAN_HAIR_STRIP_COLUMNS;
  for (let i: number = 0; i < indices!.length; i += 3)
    assert.equal(new Set([0, 1, 2].map((k: number): boolean => indices![i + k]! < second)).size, 1);
});

test("two hairs meet unless a part lies between them", (): void => {
  // The first part weighs three times the second.
  const sum = (a: number, b: number): number => 3 * a + b;
  for (const a of [-1, 0, 1])
    for (const b of [-1, 0, 1])
      for (const c of [-1, 0, 1])
        for (const d of [-1, 0, 1])
          assert.equal(meetHumanHairSides(sum(a, b), sum(c, d)), a * c >= 0 && b * d >= 0, `${a} ${b} ${c} ${d}`);
});

test("stations go to the bend of a card and keep its ends", (): void => {
  // Straight down for 30 mm, then around a corner for 5 mm.
  const path: AutoMovieVector3Tuple[] = Array.from({ length: 36 }, (_: unknown, i: number): AutoMovieVector3Tuple =>
    [0.001 * Math.max(0, i - 30), -0.001 * Math.min(30, i), 0]);
  const arcs: number[] = path.map((_: unknown, i: number): number => 0.001 * i);
  const four: number[] = selectHumanHairStations(path, arcs, 4);
  assert.equal(four.length, 4);
  assert.equal(four[0], 0);
  assert.equal(four[3], 35);
  assert.ok(four.includes(30));
  const all: number[] = selectHumanHairStations(path, arcs, 40);
  // A piece longer than 9.5 mm is split near its middle, so none is left that long.
  all.slice(1).forEach((row: number, i: number): void => assert.ok(row > all[i]! && row - all[i]! <= 10));
});
