import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { prepareLoftCurves } from "./prepareLoftCurves";

test("turn sequences share the first matching line without encoding integer keys", () => {
  for (const count of [12, 24]) {
    const width = count + 4;
    const height = count + 8;
    const rows = Array.from({ length: height }, (_, i) =>
      Array.from({ length: width }, (_, j): AutoMovieVector3Tuple => {
        const angle = 2 * Math.PI * j / width;
        return [cosBinary64(angle), i, sinBinary64(angle)];
      }));
    // Columns 0 and 1 have no turns. Column 2 is a prefix of column 3,
    // repeated by column 4. The end turns also reach the opposite line.
    const turns = [
      { row: 0, points: [width - 1] },
      { row: 4, points: [2, 3, 4] },
      { row: 10, points: [3] },
      ...Array.from({ length: width - 5 }, (_, i) => ({ row: 5 + i, points: [5 + i] })),
    ];
    for (const reverse of [false, true]) {
      const sketch: ILoftSolidSketch = {
        rows: reverse ? [...rows].reverse() : rows, detail: 0.5,
        start: [0, reverse ? height : -1, 0], end: [0, reverse ? -1 : height, 0],
        turns: turns.map((entry) => ({
          ...entry, row: reverse ? height - 1 - entry.row : entry.row,
        })),
      };
      let calls = 0;
      let characters = 0;
      const join = Array.prototype.join;
      let curves: ReturnType<typeof prepareLoftCurves>;
      try {
        Array.prototype.join = function (this: unknown[], separator?: string): string {
          const text = join.call(this, separator);
          ++calls;
          characters += text.length;
          return text;
        };
        curves = prepareLoftCurves(sketch);
      } finally {
        Array.prototype.join = join;
      }
      assert.equal(calls, 0);
      assert.equal(characters, 0);
      assert.deepEqual(curves.owned.slice(0, 5), [0, 0, 1, 2, 1]);
      const expected: number[][] = [];
      for (let j = 0; j < width; ++j) {
        const indices: number[] = [];
        for (const [i, { row, turned }] of curves.sequence.entries()) {
          const column = turned ? (j + width / 2) % width : j;
          if (sketch.turns!.some((entry) => entry.row === row && entry.points.includes(column)))
            indices.push(i);
        }
        if (!expected.some((line) => line.length === indices.length &&
            line.every((value, i) => indices[i] === value))) expected.push(indices);
        assert.deepEqual(curves.lines[curves.owned[j]!]!.turns, indices);
      }
      assert.deepEqual(curves.lines.map((line) => line.turns), expected);
    }
  }
});
