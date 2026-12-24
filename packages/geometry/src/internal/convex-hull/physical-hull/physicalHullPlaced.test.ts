import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { convexSolidOracle } from "../../test/engine/convexSolidOracle";
import { makeRng } from "../../test/engine/makeRng";
import { seededConvexSolids } from "../../test/engine/seededConvexSolids";
import { seededPlacement } from "../../test/engine/seededPlacement";
import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { prepareDeepestHullSegment } from "./prepareDeepestHullSegment";
import { prepareReadPhysicalHullFacesPoint } from "./prepareReadPhysicalHullFacesPoint";
import { prepareSolveHullSegment } from "./prepareSolveHullSegment";

const FACTORS: readonly number[] = [1e-3, 1, 1e3];
const SEEDS: readonly number[] = [1, 2, 3];

/** Every solid in every size, turned and moved, beside its plain oracle. */
function each(
  read: (props: {
    readonly name: string;
    readonly rng: () => number;
    readonly corners: number;
    readonly factor: number;
    readonly hull: IAutoMoviePhysicalHullFaces.IHull;
    readonly oracle: ReturnType<typeof convexSolidOracle>;
    readonly place: (point: IAutoMovieVector3) => IAutoMovieVector3;
  }) => void,
): void {
  for (const seed of SEEDS)
    for (const factor of FACTORS) {
      const rng: () => number = makeRng(seed);
      for (const { name, points } of seededConvexSolids(rng)) {
        const { place } = seededPlacement(rng, factor);
        read({
          name: `${name}, seed ${seed}, size ${factor}`,
          rng,
          corners: points.length,
          factor,
          hull: buildPhysicalHullFaces(points.map(place)),
          oracle: convexSolidOracle(points),
          place,
        });
      }
    }
}

/** A place within 1.5 of the origin on every axis. */
function somewhere(rng: () => number): IAutoMovieVector3 {
  return { x: 3 * rng() - 1.5, y: 3 * rng() - 1.5, z: 3 * rng() - 1.5 };
}

describe("a physical hull that is turned, moved and sized", () => {
  test("has the faces, corners and edges of the plain solid", () => {
    each(({ name, corners, hull, oracle }): void => {
      assert.equal(hull.faces.length, oracle.faces, name);
      assert.equal(hull.vertices.length, corners, name);
      // Euler: corners less edges plus faces are 2.
      const edges: number = hull.faces.reduce((sum: number, face): number => sum + face.loop.length, 0) / 2;
      assert.equal(corners - edges + hull.faces.length, 2, name);
      for (const { normal, offset, loop } of hull.faces) {
        const height = (p: IAutoMovieVector3): number => normal.x * p.x + normal.y * p.y + normal.z * p.z - offset;
        assert.ok(hull.vertices.every((p: IAutoMovieVector3): boolean => height(p) <= 2 * hull.tolerance), name);
        assert.ok(loop.every((p: IAutoMovieVector3): boolean => Math.abs(height(p)) <= 2 * hull.tolerance), name);
      }
    });
  });

  test("reads the signed distance of the plain solid, sized", () => {
    each(({ name, rng, factor, hull, oracle, place }): void => {
      const read = prepareReadPhysicalHullFacesPoint(hull, false);
      for (let i: number = 0; i < 20; ++i) {
        const point: IAutoMovieVector3 = somewhere(rng);
        const [actual, expected]: number[] = [read(place(point)), factor * oracle.signed(point)];
        assert.ok(Math.abs(actual! - expected!) <= 2 * hull.tolerance, `${name}: ${actual} is not ${expected}`);
      }
    });
  });

  test("leaves no place of a segment nearer or deeper than the one it finds", () => {
    each(({ name, rng, factor, hull, oracle, place }): void => {
      const solve = prepareSolveHullSegment(hull);
      for (let i: number = 0; i < 6; ++i) {
        const [a, b]: IAutoMovieVector3[] = [somewhere(rng), somewhere(rng)];
        const at = (t: number): number =>
          factor *
          oracle.signed({ x: a!.x + t * (b!.x - a!.x), y: a!.y + t * (b!.y - a!.y), z: a!.z + t * (b!.z - a!.z) });
        const found: number = at(solve(place(a!), place(b!)));
        for (let k: number = 0; k <= 50; ++k)
          assert.ok(at(k / 50) >= found - 2 * hull.tolerance, `${name}: ${at(k / 50)} at ${k / 50} beats ${found}`);
      }
    });
  });

  test("finds the deepest place among every meeting of two planes", () => {
    each(({ name, rng, hull, place }): void => {
      const deepest = prepareDeepestHullSegment(hull.faces);
      for (let i: number = 0; i < 6; ++i) {
        const [a, b]: IAutoMovieVector3[] = [place(somewhere(rng)), place(somewhere(rng))];
        const lines: number[][] = hull.faces.map(({ normal, offset }): number[] => [
          normal.x * a!.x + normal.y * a!.y + normal.z * a!.z - offset,
          normal.x * (b!.x - a!.x) + normal.y * (b!.y - a!.y) + normal.z * (b!.z - a!.z),
        ]);
        const highest = (t: number): number => Math.max(...lines.map(([level, slope]: number[]): number => level! + slope! * t));
        // The greatest of straight lines is least at an end or where two of them meet.
        let least: number = Math.min(highest(0), highest(1));
        for (const [level, slope] of lines)
          for (const [otherLevel, otherSlope] of lines) {
            const t: number = (otherLevel! - level!) / (slope! - otherSlope!);
            if (t > 0 && t < 1) least = Math.min(least, highest(t));
          }
        const found: number | null = deepest(a!, b!);
        // A segment that only grazes the hull may be told either way.
        if (Math.abs(least) <= hull.tolerance) continue;
        assert.equal(found === null, least > 0, name);
        if (found !== null) assert.ok(highest(found) <= least + hull.tolerance, `${name}: ${highest(found)} is above ${least}`);
      }
    });
  });
});
