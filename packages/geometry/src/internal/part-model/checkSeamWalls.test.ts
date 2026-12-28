import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { checkSeamWalls } from "./checkSeamWalls";

test("separated moving walls require no triangle queries at either resolution", () => {
  for (const columns of [8, 16]) {
    const positions: number[] = [];
    const indices: number[] = [];
    const rows = 5;
    const walls = [];
    for (const [loop, radius] of [0.04, 0.01].entries()) {
      walls.push({ first: positions.length, columns, rows });
      for (let r = 0; r < rows; ++r) {
        const t = r / (rows - 1);
        const bent = radius + (loop ? 1 : -1) * 0.08 * 0.1 * t * (1 - t) * (1 - t);
        for (let i = 0; i < columns; ++i) {
          const angle = 2 * Math.PI * (loop ? -i : i) / columns;
          const c = positions.length / 3;
          const d = i + 1 === columns ? c + 1 - columns : c + 1;
          positions.push(bent * cosBinary64(angle), 0.08 * t, bent * sinBinary64(angle));
          if (r) indices.push(c - columns, d - columns, c, d - columns, d, c);
        }
      }
    }
    // Both bend towards the other. Their maximum combined displacement
    // is twice the peak of t(1-t)^2 times the strip length and slope.
    assert.ok(2 * 4 / 27 * 0.08 * 0.1 < 0.04 * cosBinary64(Math.PI / columns) - 0.01);
    let reads = 0;
    const mesh: IAutoMovieMesh = {
      positions, normals: null, uvs: null, skin: null,
      get indices() { ++reads; return indices; },
    };
    checkSeamWalls(mesh, walls);
    assert.equal(reads, 0);
    // Ask for an independent triangle check of the same two walls.
    checkSeamWalls(mesh, walls.map((wall) => ({ ...wall, columns: 0 })));
    assert.ok(reads > 0);
  }
});
