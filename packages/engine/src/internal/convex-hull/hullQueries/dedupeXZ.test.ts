import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { dedupeXZ } from "./dedupeXZ";

describe("dedupeXZ", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });

  test("keeps the first point at each XZ coordinate, ignoring y", () => {
    const a: IAutoMovieVector3 = p(0, 0, 5);
    const b: IAutoMovieVector3 = p(1, 0);
    const points: IAutoMovieVector3[] = [a, b, p(0, 0, -2), p(1, 0, 9)];
    const kept: IAutoMovieVector3[] = dedupeXZ(points);
    assert.equal(kept.length, 2);
    assert.equal(kept[0], a);
    assert.equal(kept[1], b);
  });

  test("returns distinct points unchanged in order", () => {
    const points: IAutoMovieVector3[] = [p(2, 1), p(0, 3), p(1, 1)];
    assert.deepEqual(dedupeXZ(points), points);
  });
});
