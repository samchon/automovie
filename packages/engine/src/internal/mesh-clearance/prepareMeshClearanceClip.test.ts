import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import { prepareMeshClearanceClip } from "./prepareMeshClearanceClip";

const triangle = (points: number[][], area: number): IProjectedClearanceTriangle => ({ points, vertices: [0, 1, 2], ordinal: 0, area, bounds: [0, 0, 2, 2] });
const SQUARE: number[][] = [
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
];
const shoelace = (polygon: number[][]): number =>
  polygon.reduce((sum: number, p: number[], k: number): number => {
    const q: number[] = polygon[(k + 1) % polygon.length]!;
    return sum + p[0]! * q[1]! - q[0]! * p[1]!;
  }, 0) / 2;

describe("prepareMeshClearanceClip", () => {
  test("clips a polygon to the triangle, keeping vertices on its edges", () => {
    // Against the hypotenuse x + y = 2: (2, 0) and (0, 2) lie on it and (2, 2)
    // is outside, so each crossing lands on a kept vertex.
    const clip = prepareMeshClearanceClip(
      triangle(
        [
          [0, 0, 0],
          [2, 0, 0],
          [0, 2, 0],
        ],
        4,
      ),
    );
    assert.deepEqual(clip(SQUARE), [
      [0, 0],
      [2, 0],
      [2, 0],
      [0, 2],
      [0, 2],
    ]);
    // A polygon inside the triangle is kept; one outside vanishes.
    const inner: number[][] = [
      [0.25, 0.25],
      [0.75, 0.25],
      [0.25, 0.75],
    ];
    assert.deepEqual(clip(inner), inner);
    assert.deepEqual(
      clip([
        [3, 3],
        [4, 3],
        [3, 4],
      ]),
      [],
    );
  });

  test("clips the same region from a clockwise triangle", () => {
    const clip = prepareMeshClearanceClip(
      triangle(
        [
          [0, 0, 0],
          [0, 2, 0],
          [2, 0, 0],
        ],
        -4,
      ),
    );
    assert.equal(shoelace(clip(SQUARE)), 2);
  });

  test("refuses an edge distance that overflows", () => {
    const clip = prepareMeshClearanceClip(
      triangle(
        [
          [0, 0, 0],
          [2, 0, 0],
          [0, 2, 0],
        ],
        4,
      ),
    );
    assert.throws(() => clip([[1e308, 1e308]]), /clipping must remain finite/);
  });
});
