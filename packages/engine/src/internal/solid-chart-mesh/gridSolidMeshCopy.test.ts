import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { gridSolidMeshCopy } from "./gridSolidMeshCopy";

describe("gridSolidMeshCopy", () => {
  const jet = (): IAutoMovieSolidSurface.IJet => ({
    p: [1, 2, 3],
    u: [1, 0, 0],
    v: [0, 2, 0],
    uu: [0, 0, 1],
    uv: [0, 1, 0],
    vv: [1, 0, 0],
  });

  test("copies a regular jet member by member", () => {
    const source: IAutoMovieSolidSurface.IJet = jet();
    const copied = gridSolidMeshCopy(source);
    assert.deepEqual(copied, { success: true, value: jet() });
    if (copied.success) for (const key of ["p", "u", "v", "uu", "uv", "vv"] as const) assert.notEqual(copied.value[key], source[key]);
  });

  test("keeps the reading when the source reuses its storage afterwards", () => {
    const source: IAutoMovieSolidSurface.IJet = jet();
    const copied = gridSolidMeshCopy(source);
    source.p[0] = 99;
    assert.ok(copied.success && copied.value.p[0] === 1);
  });

  test("refuses a jet with parallel or vanished tangents", () => {
    const reason: string = "face grid needs regular representable chart jets; a contracted pole needs its closure owner";
    assert.deepEqual(gridSolidMeshCopy({ ...jet(), v: [2, 0, 0] }), { success: false, reason });
    assert.deepEqual(gridSolidMeshCopy({ ...jet(), u: [0, 0, 0] }), { success: false, reason });
  });
});
