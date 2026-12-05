import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { standingLariatArchetype } from "./standingLariatArchetype";

function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert(Math.abs(actual - expected) <= tolerance, `${label}: ${actual}, ${expected} expected`);
}

function polyline(points: IAutoMovieVector3[]): number {
  let sum: number = 0;
  for (let k: number = 1; k < points.length; ++k) sum += AutoMovieEngineVector3.distance(points[k - 1]!, points[k]!);
  return sum;
}

describe("standingLariatArchetype", (): void => {
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 1.2, 0);
  // The ends lie 10 m apart.
  const to: IAutoMovieVector3 = AutoMovieEngineVector3.create(6, 1.2, 8);

  test("runs a rope no longer than the ends' distance straight between them, taut and unsagging", (): void => {
    for (const length of [10, 9.5]) {
      const standing = standingLariatArchetype(from, to, length, 8);
      assert.equal(standing.taut, true);
      assert.equal(standing.sag, 0);
      assert.equal(standing.points.length, 9);
      standing.points.forEach((p: IAutoMovieVector3, k: number): void => {
        const expected: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(from, to)(k / 8);
        near(AutoMovieEngineVector3.distance(p, expected), 0, 1e-12, `point ${k} on the line`);
      });
    }
  });

  test("hangs a longer rope in a parabola from end to end, sagging most at its middle", (): void => {
    const standing = standingLariatArchetype(from, to, 10.4, 16);
    assert.equal(standing.taut, false);
    near(standing.sag, Math.sqrt((3 * 10 * 0.4) / 8), 1e-12, "sag");
    assert.deepEqual(standing.points[0], from);
    near(AutoMovieEngineVector3.distance(standing.points[16]!, to), 0, 1e-12, "far end");
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(from, to)(0.5);
    near(middle.y - standing.points[8]!.y, standing.sag, 1e-12, "middle drop");
    near(standing.points[8]!.x, middle.x, 1e-12, "middle hangs straight down");
    near(standing.points[8]!.z, middle.z, 1e-12, "middle hangs straight down");
    for (let k: number = 1; k < 16; ++k) assert(standing.points[k]!.y < AutoMovieEngineVector3.prepareLerp(from, to)(k / 16).y, `point ${k} below the chord`);
  });

  test("keeps the rope's length to the parabola's second order while it sags a little", (): void => {
    // The parabola's length runs short of the rope by about 0.9 slack² / chord, its fourth-order term.
    for (const slack of [0.01, 0.1, 0.3]) {
      const standing = standingLariatArchetype(from, to, 10 + slack, 512);
      near(polyline(standing.points), 10 + slack, (slack * slack) / 10, `slack ${slack}`);
    }
  });

  test("draws the lariat's 16 segments by default", (): void => {
    assert.equal(standingLariatArchetype(from, to, 11).points.length, 17);
  });
});
