import {
  AutoMovieEngineLoftChain,
  AutoMovieEngineLoftJet,
  AutoMovieEngineLoftPoint,
  AutoMovieEngineLoftViewFullSource,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieLoftViewFullSource,
  IAutoMovieSolidSurface,
  IAutoMovieViewAxisJet,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { ConstructionNativeContinuation as Made } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionNativeContinuation";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A loft chain of the polynomial circle r(y) = 3 + y + y^2 (a circle about the
 * y axis whose radius is that polynomial in the station y, authored with exact
 * first and second station derivatives) is read by `AutoMovieEngineLoftChain`,
 * `AutoMovieEngineLoftJet` and `AutoMovieEngineLoftPoint` against the closed
 * form
 *
 * P = (r cos t, y, r sin t), p_s = (r' cos t, 1, r' sin t), p_t = (-r sin t, 0,
 * r cos t), p_ss = (2 cos t, 0, 2 sin t), p_st = (-r' sin t, 0, r' cos t), p_tt
 * = (-r cos t, 0, -r sin t), with r' = 1 + 2y,
 *
 * Every component within 2e-8.
 *
 * Chain: stations 0, 0.5 and 1, section order 64, 40 samples.
 *
 * Scenarios:
 *
 * 1. `AutoMovieEngineLoftChain.bracket` of 0.25 is the layers [0, 1] and of 0.75
 *    the layers [1, 2].
 * 2. `AutoMovieEngineLoftJet.at` at stations 0, 0.125, 0.5, 0.9, 1 and phases
 *    -0.31, 0, 0.77, 3.7 equals the closed form in all six vectors.
 * 3. `AutoMovieEngineLoftPoint.point` and `AutoMovieEngineLoftPoint.point` equal
 *    the closed point, and `AutoMovieEngineLoftPoint.sampler` of a station at
 *    several phases gives the same points as `point`.
 * 4. Original-source reads agree with the same closed form across repeated and
 *    shuffled stations. A retained point reader keeps its station, and direct
 *    reads continue to obtain their own world axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names full second-order jets, knot brackets and consistent point/sampler routes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the six derivative vectors and public samplers on a polynomial-radius chain and its original source at authored and interior stations. The source case shuffles stations, retains a point reader, and counts calls to the supplied world axis.
 * @evidence contracts/development/testing.md#independent-expectations Differentiating (r cos φ, y, r sin φ) with r = 3+y+y² gives the six expected vectors. The three stated layer stations separately determine the two brackets.
 */
export function test_engine_geometry_loft_jet(): void {
  const source: IAutoMovieViewPart = Made.source("circle", 64, 40, 0);
  const chain: IAutoMovieLoftChain = Made.chain(source);
  function near(
    actual: readonly number[],
    expected: readonly number[],
  ): boolean {
    return (
      actual.length === expected.length &&
      actual.every((value: number, index: number): boolean =>
        nclose(value, expected[index]!, 2e-8),
      )
    );
  }

  TestValidator.equals(
    "bracket low",
    AutoMovieEngineLoftChain.bracket(chain, 0.25),
    [0, 1],
  );
  TestValidator.equals(
    "bracket high",
    AutoMovieEngineLoftChain.bracket(chain, 0.75),
    [1, 2],
  );

  const keys: (keyof IAutoMovieLoftSurfaceJet)[] = [
    "p",
    "s",
    "t",
    "ss",
    "st",
    "tt",
  ];
  const stations: number[] = [0, 0.125, 0.5, 0.9, 1];
  const phases: number[] = [-0.31, 0, 0.77, 3.7];
  for (const s of stations)
    for (const phi of phases) {
      const expected: IAutoMovieLoftSurfaceJet = Made.oracle(s, phi, 1);
      const actual: IAutoMovieLoftSurfaceJet = AutoMovieEngineLoftJet.at(
        chain,
        s,
        phi,
      );
      for (const key of keys)
        TestValidator.predicate(
          `jet ${key} at ${s}/${phi}`,
          near(actual[key], expected[key]),
        );
      TestValidator.predicate(
        `chain point at ${s}/${phi}`,
        near(AutoMovieEngineLoftPoint.point(chain, s, phi), expected.p),
      );
      TestValidator.predicate(
        `loft point at ${s}/${phi}`,
        near(AutoMovieEngineLoftPoint.point(chain, s, phi), expected.p),
      );
    }
  for (const s of stations) {
    const read = AutoMovieEngineLoftPoint.sampler(chain, s);
    for (const phi of phases)
      TestValidator.equals(
        `sampler at ${s}/${phi}`,
        read(phi),
        AutoMovieEngineLoftPoint.point(chain, s, phi),
      );
  }

  let valueReads: number = 0;
  let jetReads: number = 0;
  const reader: IAutoMovieLoftViewFullSource.IReader =
    AutoMovieEngineLoftViewFullSource.create({
      ...source,
      axis: {
        at: (s: number): IAutoMovieLoftSectionFrame => {
          ++valueReads;
          return source.axis.at(s);
        },
        jet: (s: number): IAutoMovieViewAxisJet.IJet | null => {
          ++jetReads;
          return source.axis.jet!(s);
        },
      },
    });
  const held: (phase: number) => AutoMovieVector3Tuple = reader.pointAt(0.5);
  const queries: [number, number][] = [
    [0.5, 0.77],
    [0.5, -0.31],
    [0.125, 3.7],
    [0.5, 0.77],
  ];
  for (const [s, phase] of queries) {
    const expected: IAutoMovieLoftSurfaceJet = Made.oracle(s, phase, 1);
    const actual: IAutoMovieSolidSurface.IJet = reader.jet(s, phase);
    const vectors: readonly AutoMovieVector3Tuple[] = [
      actual.p,
      actual.u,
      actual.v,
      actual.uu,
      actual.uv,
      actual.vv,
    ];
    for (const [index, key] of keys.entries())
      TestValidator.predicate(
        `original jet ${key} at ${s}/${phase}`,
        near(vectors[index]!, expected[key]),
      );
    TestValidator.predicate(
      `original point at ${s}/${phase}`,
      near(reader.point(s, phase), expected.p),
    );
    // A caller can edit a returned vector without affecting later samples.
    actual.p[0] = -100;
  }
  TestValidator.predicate(
    "retained original point",
    near(held(0.77), Made.oracle(0.5, 0.77, 1).p),
  );
  TestValidator.equals("axis values read", valueReads, queries.length + 1);
  TestValidator.equals("axis jets read", jetReads, queries.length);
}
