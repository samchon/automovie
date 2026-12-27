import assert from "node:assert/strict";
import { test } from "vitest";

import { thinLoftCreases } from "./thinLoftCreases";

/** A closed sheet of square faces, joined at opposite sides, with seven rows of seven vertices. */
const SIDE: number = 7;
const FACES: number[][] = Array.from({ length: SIDE * SIDE }, (_, i) => {
  const [row, column]: [number, number] = [Math.floor(i / SIDE), i % SIDE];
  const [below, right]: [number, number] = [(row + 1) % SIDE, (column + 1) % SIDE];
  return [i, row * SIDE + right, below * SIDE + right, below * SIDE + column];
});

/** The rows of the sheet after thinning, where `#` marks a vertex on a crease. */
function thin(rows: readonly string[], corners: readonly number[] = []): string[] {
  const creased: boolean[] = [...rows.join("")].map((mark) => mark === "#");
  thinLoftCreases({ faces: FACES, creased, corners: new Set(corners), skinsOf: () => [[0], [1]] });
  return rows.map((_, row) =>
    creased.slice(row * SIDE, (row + 1) * SIDE).map((sharp) => sharp ? "#" : ".").join(""));
}

/** Pieces that the marked vertices fall into, where corners of one face hold together. */
function countPieces(rows: readonly string[]): number {
  const left: Set<number> = new Set([...rows.join("")].flatMap((mark, id) => mark === "#" ? [id] : []));
  let count: number = 0;
  for (const start of left) {
    ++count;
    left.delete(start);
    const open: number[] = [start];
    for (const id of open)
      for (const face of FACES)
        if (face.includes(id)) for (const v of face) if (left.delete(v)) open.push(v);
  }
  return count;
}

/** The first and the last row and column that hold a marked vertex. */
function boundsOf(rows: readonly string[]): number[] {
  const marked: number[] = [...rows.join("")].flatMap((mark, id) => mark === "#" ? [id] : []);
  const lines: number[][] = [marked.map((id) => Math.floor(id / SIDE)), marked.map((id) => id % SIDE)];
  return lines.flatMap((line) => [Math.min(...line), Math.max(...line)]);
}

test("a crease of one line keeps every vertex, straight, bent or crossed", () => {
  for (const rows of [
    [".......", ".......", "#######", ".......", ".......", ".......", "......."],
    [".......", ".#.....", "..#....", "...#...", "...#...", "...#...", "......."],
    [".......", "...#...", "...#...", ".#####.", "...#...", "...#...", "......."],
    [".......", "..#....", "..#####", ".......", ".......", ".......", "......."],
  ]) assert.deepEqual(thin(rows), rows);
});

test("a wide crease thins to one line that still reaches as far", () => {
  for (const rows of [
    [".......", ".......", ".#####.", ".#####.", ".......", ".......", "......."],
    [".......", ".##....", ".###...", "..###..", "...###.", "....##.", "......."],
    [".......", ".###...", ".###...", ".#####.", "...###.", "...###.", "......."],
  ]) {
    const thinned: string[] = thin(rows);
    const marks: string = thinned.join("");
    assert.ok(FACES.every((face) => face.some((id) => marks[id] === ".")), `a face on the line:\n${thinned.join("\n")}`);
    assert.equal(countPieces(thinned), 1, thinned.join("\n"));
    assert.deepEqual(boundsOf(thinned), boundsOf(rows), thinned.join("\n"));
  }
});

test("a corner stays on the crease, wherever it stands in a wide one", () => {
  const rows: string[] = [".......", ".......", ".#####.", ".#####.", ".......", ".......", "......."];
  for (let row: number = 2; row < 4; ++row)
    for (let column: number = 1; column < 6; ++column) {
      const thinned: string[] = thin(rows, [row * SIDE + column]);
      const marks: string = thinned.join("");
      assert.equal(thinned[row]![column], "#", thinned.join("\n"));
      assert.ok(FACES.every((face) => face.some((id) => marks[id] === ".")), thinned.join("\n"));
      assert.equal(countPieces(thinned), 1, thinned.join("\n"));
    }
});

test("a face between three creases that meet in its corner keeps all of them", () => {
  // Two creases run up and left from the corner, the third to the right in the row below.
  const rows: string[] = ["...#...", "...#...", "#####..", "...####", ".......", ".......", "......."];
  const corner: number = 2 * SIDE + 3;
  const creased: boolean[] = [...rows.join("")].map((mark) => mark === "#");
  const face: readonly number[] = [corner, corner + 1, corner + SIDE + 1, corner + SIDE];
  const skins: Map<number, number[][]> = new Map([
    [corner, [[0], [1], [2]]], [face[1]!, [[0], [1]]], [face[2]!, [[0], [2]]], [face[3]!, [[1], [2]]],
  ]);
  const kept = (skinsOf: (id: number) => number[][]): number => {
    const marks: boolean[] = [...creased];
    thinLoftCreases({ faces: FACES, creased: marks, corners: new Set([corner]), skinsOf });
    return face.filter((id) => marks[id]).length;
  };
  assert.equal(kept((id) => skins.get(id) ?? [[0], [1]]), 4);
  assert.ok(kept(() => [[0], [1]]) < 4);
});

test("two wide creases beside each other thin to two lines", () => {
  const thinned: string[] = thin([".......", "#######", "#######", ".......", "#######", "#######", "......."]);
  assert.equal(countPieces(thinned), 2, thinned.join("\n"));
  const marks: string = thinned.join("");
  assert.ok(FACES.every((face) => face.some((id) => marks[id] === ".")), thinned.join("\n"));
});

test("a crease along a mirror plane stays, though its reflection lies beside it", () => {
  // Half a barrel: a ring of five vertices on the plane, a ring behind it and one vertex at its end.
  const count: number = 11;
  const faces: number[][] = Array.from({ length: 5 }, (_, i) => {
    const next: number = (i + 1) % 5;
    return [
      [i, next, next + count, i + count],
      [next, i, i + 5, next + 5],
      [next + 5, i + 5, 10],
    ];
  }).flat();
  const creased: boolean[] = Array.from({ length: count }, (_, id) => id < 5);
  thinLoftCreases({ faces, creased, corners: new Set(), skinsOf: () => [] });
  assert.deepEqual(creased, Array.from({ length: count }, (_, id) => id < 5));
});
