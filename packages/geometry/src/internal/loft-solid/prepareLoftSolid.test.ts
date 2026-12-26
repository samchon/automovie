import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftSolid } from "./ILoftSolid";
import { prepareLoftSolid } from "./prepareLoftSolid";

test("refining a loft samples each outline without rereading its control points", () => {
  const rows: AutoMovieVector3Tuple[][] = [0, 1, 2].map(
    (y: number): AutoMovieVector3Tuple[] => [[4, y, 0], [0, y, 4], [-4, y, 0], [0, y, -4]],
  );
  let reads: number = 0;
  const counted: AutoMovieVector3Tuple[][] = rows.map((row) =>
    row.map((point) => new Proxy(point, {
      get(target, key): unknown {
        if (key === "0" || key === "1" || key === "2") ++reads;
        return Reflect.get(target, key);
      },
    })),
  );
  const build = (detail: number, rings: AutoMovieVector3Tuple[][]): ILoftSolid =>
    prepareLoftSolid({ rows: rings, start: [0, -1, 0], end: [0, 3, 0], detail });
  const coarse: ILoftSolid = build(0.5, counted);
  const first: number = reads;
  assert.ok(first > 0);
  reads = 0;
  const fine: ILoftSolid = build(0.25, counted);
  assert.ok(fine.positions.length > coarse.positions.length);
  assert.equal(reads, first);
  assert.deepEqual(fine, build(0.25, rows));
});
