import { AutoMovieEngineConstruction } from "@automovie/engine";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidRail,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { ConstructionShapes } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionShapes";

/**
 * A clamped join shrinks its chords where they do not fit and keeps them
 * elsewhere, as a bevel's clamped overlap does.
 *
 * Fixture: a post of radius r = 15 mm stands square on a beam of radius R = 15.5
 * mm. Unrolled, the crossing on the post is `h(s) = sqrt(R^2 - r^2 sin^2(s /
 * r))`, whose valley has the radius of curvature `h0 = sqrt(R^2 - r^2)`, 3.9 mm.
 * A rail square to the curve on the valley's inner side folds past that distance,
 * so a 6 mm chord does not fit there and fits on the crests.
 *
 * Scenarios:
 *
 * 1. Without the clamp the join is refused.
 * 2. With it the join stands, its chords in the two valleys under `h0` and on the
 *    two crests 6 mm, and nowhere over.
 * 3. Neighbouring chords differ by a sixth of the largest at most, so the width
 *    runs down smoothly.
 * 4. A 1 mm chord, which fits everywhere, is the same with and without the clamp.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the unrolled curve, its radius and each expected chord.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the realized rails' distances from the curve.
 * @evidence contracts/development/testing.md#independent-expectations The valley's radius of curvature follows from the two radii alone.
 * @evidence contracts/development/testing.md#distinguishing-cases The unclamped join, the crests and a fitting chord separate a local shrink from none and from a whole one.
 */
export function test_engine_geometry_construction_join_clamp(): void {
  const R: number = 0.0155;
  const r: number = 0.015;
  const h0: number = 1000 * Math.sqrt(R * R - r * r);
  function realize(
    width: number,
    clamp: boolean,
  ): IAutoMovieConstructionRealization.IRealization {
    const host: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "beam",
      {
        origin: { x: -0.1, y: 0, z: 0 },
        u: { x: 0, y: 0, z: 1 },
        v: { x: 0, y: 1, z: 0 },
      },
      R,
      0.2,
    );
    const part: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "post",
      {
        origin: { x: 0, y: 0, z: 0 },
        u: { x: 0, y: 1, z: 0 },
        v: { x: 1, y: 0, z: 0 },
      },
      r,
      0.08,
    );
    const node: IAutoMovieConstructionNode = ConstructionShapes.join(
      "merge",
      "blend.post",
      host,
      part,
      {
        partFace: "post",
        hostFace: "beam",
        part: { station: R + 0.0001, phase: Math.PI / 2 },
        host: { station: 0.1 + r, phase: 0.01 },
      },
      {
        part: { type: "chord", value: width },
        host: { type: "chord", value: 0.001 },
      },
      { type: "arc" },
    );
    return AutoMovieEngineConstruction.realize(
      {
        name: "made",
        root: {
          ...node,
          ...(clamp ? { clamp: true } : {}),
        } as IAutoMovieConstructionNode,
      },
      { chord: 1e-4 },
    );
  }
  function chords(
    real: IAutoMovieConstructionRealization.IRealization,
  ): { point: readonly number[]; chord: number }[] {
    const join = real.joins[0]?.join;
    if (join === undefined)
      throw new Error(real.diagnostics[0]?.detail ?? "no join");
    return join.curve.points.map((p: IAutoMovieSolidIntersection.IPoint) => {
      const rail: IAutoMovieSolidRail.IRail = join.rail(p.t)!;
      return {
        point: p.point,
        chord: Math.hypot(
          ...rail.partPoint.map(
            (x: number, k: number): number => x - p.point[k]!,
          ),
        ),
      };
    });
  }
  TestValidator.predicate(
    "refused unclamped",
    realize(0.006, false).diagnostics.length !== 0,
  );
  const made: IAutoMovieConstructionRealization.IRealization = realize(
    0.006,
    true,
  );
  TestValidator.equals(
    "diagnostics",
    made.diagnostics.map((d) => d.detail),
    [],
  );
  const read = chords(made);
  for (const { point, chord } of read) {
    TestValidator.predicate("never wider", chord < 6 + 1e-3);

    // The beam runs along x, so the crossing is lowest on the post's +-y sides and highest on its +-x sides.
    const [c, s]: [number, number] = [
      Math.abs(point[0]! / (1000 * r)),
      Math.abs(point[1]! / (1000 * r)),
    ];
    if (s > 0.9999) TestValidator.predicate(`valley ${chord}`, chord < h0);
    if (c > 0.95) TestValidator.predicate(`crest ${chord}`, chord > 6 - 1e-2);
  }
  read.forEach(({ chord }, k: number): void =>
    TestValidator.predicate(
      "smooth",
      Math.abs(chord - read[(k + 1) % read.length]!.chord) <= 1,
    ),
  );
  const [free, held] = [realize(0.001, false), realize(0.001, true)];
  TestValidator.equals("fitting unclamped", free.diagnostics.length, 0);
  TestValidator.predicate(
    "a fitting chord stays",
    chords(held).every(
      ({ chord }, k: number): boolean =>
        Math.abs(chord - chords(free)[k]!.chord) < 1e-9,
    ),
  );
}
