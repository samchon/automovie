import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISweepSample } from "./ISweepSample";
import { samplePoint } from "./samplePoint";
import { squaredBoxGap } from "./squaredBoxGap";

const still = (p: IAutoMovieVector3) => samplePoint(p, p, 0);
const cell = (first: IAutoMovieVector3[], second: IAutoMovieVector3[]) => {
  const s: ISweepSample = {
    at: 0,
    first: [still(first[0]!), still(first[1]!)],
    second: [still(second[0]!), still(second[1]!)],
  };
  return { start: s, end: s };
};

describe("squaredBoxGap", (): void => {
  test("is zero for overlapping boxes", (): void => {
    const c = cell(
      [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }],
      [{ x: 1, y: -1, z: 0 }, { x: 1, y: 1, z: 0 }],
    );
    assert.equal(squaredBoxGap(c), 0);
  });

  test("never exceeds the squared Euclidean box gap", (): void => {
    // Boxes [0,1]^3-ish separated by 3 on x and 4 on y: the gap is 5, squared 25.
    const c = cell(
      [{ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }],
      [{ x: 4, y: 5, z: 0 }, { x: 5, y: 6, z: 0 }],
    );
    const squared: number = squaredBoxGap(c);
    assert.ok(squared <= 25 && squared > 25 - 1e-12, String(squared));
  });
});
