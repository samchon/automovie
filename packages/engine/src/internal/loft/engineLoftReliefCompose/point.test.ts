import type { AutoMovieVector3Tuple, IAutoMovieLoftRelief } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { point } from "./point";

const bump: IAutoMovieLoftRelief = {
  name: "bump",
  stations: { start: 10, end: 30 },
  phases: { start: 0, end: 1 },
  axis: [1, 0, 0],
  rows: 7,
  columns: 7,
  heights: Array.from({ length: 49 }, (_: unknown, index: number): number =>
    index === 24 ? 9 : 0,
  ),
};

describe("point", () => {
  test("adds each relief's height along its direction, in place", () => {
    // The bump's peak is 4 mm; a second, turned copy adds 4 mm along +z.
    const p: AutoMovieVector3Tuple = [1, 2, 3];
    point(p, [bump, { ...bump, axis: [0, 0, 1] }], 20, 0.5);
    assert.deepEqual(p, [5, 2, 7]);
  });

  test("leaves the point unchanged outside every window", () => {
    const p: AutoMovieVector3Tuple = [1, 2, 3];
    point(p, [bump], 40, 0.5);
    assert.deepEqual(p, [1, 2, 3]);
  });

  test("refuses a nonzero relief at a collapsed pole", () => {
    assert.throws(() => point([0, 0, 0], [bump], 20, 0.5, true), /deformed pole/);
  });
});
