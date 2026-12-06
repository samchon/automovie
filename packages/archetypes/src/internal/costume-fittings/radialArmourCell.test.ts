import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { radialArmourCell } from "./radialArmourCell";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A square face in the plane z = d, centred on the z axis. */
function face(d: number): readonly IAutoMovieVector3[] {
  return [
    { x: -1, y: -1, z: d },
    { x: 1, y: -1, z: d },
    { x: 1, y: 1, z: d },
    { x: -1, y: 1, z: d },
  ];
}

function zOf(points: readonly IAutoMovieVector3[]): readonly number[] {
  return points.map((p: IAutoMovieVector3): number => p.z);
}

function close(actual: readonly number[], expected: number): boolean {
  return actual.every((v: number): boolean => Math.abs(v - expected) < 1e-12);
}

describe("radialArmourCell", (): void => {
  test("offsets an unfitted plate inward by its wall", (): void => {
    const cell: ReturnType<typeof radialArmourCell> = radialArmourCell(
      "plate",
      face(2),
      ORIGIN,
      0.1,
    );
    assert.equal(cell.points.length, 8);
    assert.ok(close(zOf(cell.points.slice(0, 4)), 2), "outer face kept");
    assert.ok(close(zOf(cell.points.slice(4)), 1.9), "inner face a wall in");
  });

  test("gauges an unfitted course's wall at its least supported face", (): void => {
    const cell: ReturnType<typeof radialArmourCell> = radialArmourCell(
      "plate",
      face(2),
      ORIGIN,
      0.1,
      undefined,
      "radial",
      1,
    );
    // The shared inner ratio is 1 - wall / minimum, here 0.9.
    assert.ok(close(zOf(cell.points.slice(4)), 1.8));
  });

  test("moves a fitted radial face out to cavity plus wall and its inner face onto the cavity", (): void => {
    const cell: ReturnType<typeof radialArmourCell> = radialArmourCell(
      "bowl",
      face(2),
      ORIGIN,
      0.1,
      0.5,
    );
    assert.ok(close(zOf(cell.points.slice(0, 4)), 0.6));
    assert.ok(close(zOf(cell.points.slice(4)), 0.5));
  });

  test("keeps a placed lattice face and shares the cavity's inner ratio", (): void => {
    const cell: ReturnType<typeof radialArmourCell> = radialArmourCell(
      "bowl",
      face(2),
      ORIGIN,
      0.1,
      0.5,
      "lattice",
    );
    assert.ok(close(zOf(cell.points.slice(0, 4)), 2));
    assert.ok(close(zOf(cell.points.slice(4)), (2 * 0.5) / 0.6));
  });

  test("keeps an axial face's heights while it scales across the axis", (): void => {
    const side: readonly IAutoMovieVector3[] = [
      { x: 2, y: -1, z: -1 },
      { x: 2, y: 1, z: -1 },
      { x: 2, y: 1, z: 1 },
      { x: 2, y: -1, z: 1 },
    ];
    const cell: ReturnType<typeof radialArmourCell> = radialArmourCell(
      "guard",
      side,
      ORIGIN,
      0.1,
      undefined,
      "axis",
    );
    const inner: readonly IAutoMovieVector3[] = cell.points.slice(4);
    assert.deepEqual(
      inner.map((p: IAutoMovieVector3): number => p.y),
      side.map((p: IAutoMovieVector3): number => p.y),
    );
    assert.ok(
      inner.every((p: IAutoMovieVector3): boolean => Math.abs(p.x - 1.9) < 1e-12),
    );
  });

  for (const wall of [0, 2, 3])
    test(`refuses a ${wall} m wall on a face 2 m out`, (): void => {
      assert.throws((): void => {
        radialArmourCell("plate", face(2), ORIGIN, wall);
      }, RangeError);
    });
});
