import type { IAutoMovieFootprintRing, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { footprintRing } from "./footprintRing";

const at = (x: number, z: number, y: number = 7): IAutoMovieVector3 => ({ x, y, z });

describe("footprintRing", () => {
  test("projects to the XZ plan and keeps the borrowed points", () => {
    const points: IAutoMovieVector3[] = [at(0, 0), at(2, 0), at(2, 3), at(0, 3)];
    const ring: IAutoMovieFootprintRing = footprintRing(points);
    assert.equal(ring.points, points);
    assert.deepEqual(ring.plan, [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 3 },
      { x: 0, y: 3 },
    ]);
    // Twice the 2 x 3 rectangle's area, positive for counterclockwise (x, z).
    assert.equal(ring.doubleArea, 12);
  });

  test("signs the untranslated shoelace by winding and gives degenerate rings zero", () => {
    assert.equal(footprintRing([at(0, 3), at(2, 3), at(2, 0), at(0, 0)]).doubleArea, -12);
    // A translated square keeps its area while every product stays exact.
    assert.equal(footprintRing([at(1000, 1000), at(1001, 1000), at(1001, 1001), at(1000, 1001)]).doubleArea, 2);
    assert.equal(footprintRing([at(0, 0), at(1, 1), at(2, 2)]).doubleArea, 0);
    assert.deepEqual(footprintRing([]), { points: [], plan: [], doubleArea: 0 });
  });
});
