import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { copySolidSurfaceJet } from "./copySolidSurfaceJet";

describe("copySolidSurfaceJet", () => {
  test("copies every vector, so a later change of the source leaves the copy", () => {
    const source: IAutoMovieSolidSurface.IJet = {
      p: [1, 2, 3],
      u: [4, 5, 6],
      v: [7, 8, 9],
      uu: [0, 0, 1],
      uv: [0, 1, 0],
      vv: [1, 0, 0],
    };
    const copy: IAutoMovieSolidSurface.IJet = copySolidSurfaceJet(source)!;
    assert.deepEqual(copy, source);
    for (const key of ["p", "u", "v", "uu", "uv", "vv"] as const) assert.notEqual(copy[key], source[key]);
    source.p[0] = 99;
    assert.equal(copy.p[0], 1);
  });

  test("keeps a missing jet missing", () => {
    assert.equal(copySolidSurfaceJet(null), null);
  });
});
