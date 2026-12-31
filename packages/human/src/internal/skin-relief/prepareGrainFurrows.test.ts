import assert from "node:assert/strict";
import { test } from "vitest";

import { fadeHumanRelief } from "./fadeHumanRelief";
import { prepareGrainFurrows } from "./prepareGrainFurrows";

test("warped furrows project only the periodic grid and its border", (): void => {
  const columns: number = 7;
  const rows: number = 5;
  const sites: number[] = [];
  for (let i: number = 0; i < columns * rows; ++i)
    sites.push(0.5, 0.5, (i + 1) / (columns * rows));
  for (const size of [32, 64]) {
    let reads: number = 0;
    const source: number[] = new Proxy(sites, {
      get(target, key): number {
        ++reads;
        return target[Number(key)]!;
      },
    });
    const cut = prepareGrainFurrows(source, columns, rows, size, 6, 3, 2, 0.25);
    const sx: number = size / columns;
    const sy: number = size / rows;
    for (let y: number = -3; y < size + 3; ++y)
      for (let x: number = -6; x < size + 6; ++x) {
        // Rank a wider neighborhood independently, keeping row order on ties.
        const distances: [number, number][] = [];
        for (let j: number = Math.floor(y / sy) - 2; j <= Math.floor(y / sy) + 2; ++j)
          for (let i: number = Math.floor(x / sx) - 2; i <= Math.floor(x / sx) + 2; ++i) {
            const dx: number = (i + 0.5) * sx - x;
            const dy: number = (j + 0.5) * sy - y;
            const cell: number = ((j + rows) % rows) * columns + (i + columns) % columns;
            distances.push([dx * dx + dy * dy, sites[3 * cell + 2]!]);
          }
        distances.sort((a, b): number => a[0] - b[0]);
        const half: number = (Math.sqrt(distances[1]![0]) - Math.sqrt(distances[0]![0])) / 2;
        assert.equal(cut(x, y), 0.25 * distances[0]![1] * fadeHumanRelief(half * half));
      }
    const width: number = columns + 2 * (1 + Math.ceil(6 / sx));
    const height: number = rows + 2 * (1 + Math.ceil(3 / sy));
    assert.ok(reads <= 3 * width * height, String(reads));
  }
});
