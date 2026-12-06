import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { insetBuildingRing } from "./insetBuildingRing";

test("insets a counterclockwise square by the setback on every side", (): void => {
  const inner: IAutoMovieProfilePoint[] = insetBuildingRing(
    [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 3 },
      { x: 0, y: 3 },
    ],
    0.5,
    "room",
  );
  const expected: IAutoMovieProfilePoint[] = [
    { x: 0.5, y: 0.5 },
    { x: 3.5, y: 0.5 },
    { x: 3.5, y: 2.5 },
    { x: 0.5, y: 2.5 },
  ];
  assert.equal(inner.length, expected.length);
  expected.forEach((want: IAutoMovieProfilePoint, i: number): void => {
    const point: IAutoMovieProfilePoint | undefined = inner[i];
    assert.ok(point && nclose(point.x, want.x, 1e-12) && nclose(point.y, want.y, 1e-12), `${i}: ${JSON.stringify(point)}`);
  });
});

test("returns the ring unchanged for a zero setback", (): void => {
  const ring: IAutoMovieProfilePoint[] = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: 2 },
  ];
  assert.deepEqual(insetBuildingRing(ring, 0, "room"), ring);
});

test("refuses a setback that reverses an inset edge", (): void => {
  assert.throws(
    () =>
      insetBuildingRing(
        [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 3 },
          { x: 0, y: 3 },
        ],
        0.6,
        "level.room",
      ),
    /^Error: level\.room has a collapsed wall setback/,
  );
});
