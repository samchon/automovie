import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { CYCLING_HELMET_SECTORS } from "./CYCLING_HELMET_SECTORS";
import { cyclingHelmetRing } from "./cyclingHelmetRing";

describe("cyclingHelmetRing", (): void => {
  test("puts one point per sector on the scaled ellipse at the given height", (): void => {
    const points: IAutoMovieVector3[] = cyclingHelmetRing(0.07, 0.5, 0.1, 0.13);
    assert.equal(points.length, CYCLING_HELMET_SECTORS);
    for (const p of points) {
      assert.equal(p.y, 0.07);
      assert.ok(nclose((p.x / 0.05) ** 2 + (p.z / 0.065) ** 2, 1));
    }
    // Sector 0 on +X, a quarter turn later on +Z, half a turn on -X.
    const rows: readonly [number, IAutoMovieVector3][] = [
      [0, { x: 0.05, y: 0.07, z: 0 }],
      [CYCLING_HELMET_SECTORS / 4, { x: 0, y: 0.07, z: 0.065 }],
      [CYCLING_HELMET_SECTORS / 2, { x: -0.05, y: 0.07, z: 0 }],
    ];
    for (const [sector, expected] of rows) {
      const point: IAutoMovieVector3 | undefined = points[sector];
      assert.ok(point !== undefined && vclose(point, expected), `sector ${sector}`);
    }
  });

  test("collapses to its axis at zero scale", (): void => {
    for (const p of cyclingHelmetRing(0.1, 0, 0.1, 0.13))
      assert.ok(vclose(p, { x: 0, y: 0.1, z: 0 }));
  });
});
