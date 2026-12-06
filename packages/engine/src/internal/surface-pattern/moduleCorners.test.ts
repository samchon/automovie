import type { IAutoMoviePatternCandidate, IAutoMoviePatternPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { moduleCorners } from "./moduleCorners";

function close(actual: IAutoMoviePatternPoint[], expected: IAutoMoviePatternPoint[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((point: IAutoMoviePatternPoint, index: number): void => {
    assert.ok(Math.abs(point.u - expected[index]!.u) < 1e-12, "u " + index);
    assert.ok(Math.abs(point.v - expected[index]!.v) < 1e-12, "v " + index);
  });
}

void test("lays the rectangle counter-clockwise about its centre", (): void => {
  close(
    moduleCorners({ center: { u: 1, v: 1 }, size: { u: 2, v: 1 }, rotationDeg: 0 } as IAutoMoviePatternCandidate),
    [{ u: 0, v: 0.5 }, { u: 2, v: 0.5 }, { u: 2, v: 1.5 }, { u: 0, v: 1.5 }],
  );
});

void test("turns the corners by the rotation in degrees", (): void => {
  // A quarter turn maps (x, y) to (-y, x).
  close(
    moduleCorners({ center: { u: 0, v: 0 }, size: { u: 2, v: 1 }, rotationDeg: 90 } as IAutoMoviePatternCandidate),
    [{ u: 0.5, v: -1 }, { u: 0.5, v: 1 }, { u: -0.5, v: 1 }, { u: -0.5, v: -1 }],
  );
});
