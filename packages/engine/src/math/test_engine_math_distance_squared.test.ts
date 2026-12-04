import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * The squared segment and prepared point readers return squared Euclidean
 * separation, subject to binary64 range.
 *
 * Scenarios:
 *
 * 1. Skew segments whose lines pass 3 apart read 9, crossing ones 0, and
 *    collinear ones with a gap of 2 read 4.
 * 2. One point against itself reads 0.
 * 3. A point beyond a segment's end reads 25 by the 3-4-5 triangle. A point
 *    2 from its middle reads 4. A repeated query gives the same result.
 * 4. Axis-aligned point pairs cover exact normal and subnormal squares,
 *    squared underflow and squared overflow.
 * 5. A prepared reader keeps the segment values it captured.
 * 6. Compare both squared readers to the squares of their metre counterparts
 *    over 200 seeded sets of endpoints.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers bounded and collapsed segments, repeated point reads and squared-distance range.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public squared segment query and prepared point reader on synthetic coordinates.
 * @evidence contracts/development/testing.md#independent-expectations Perpendicular gaps and endpoint separations give the geometric squares. Dyadic axis gaps square to a power of two, so binary64 determines the range cases. The seeded comparison checks parity with the metre readers.
 */
export function test_engine_math_distance_squared(): void {
  function p(x: number, y: number, z: number): IAutoMovieVector3 {
    return { x, y, z };
  }
  // 1.
  const start: IAutoMovieVector3 = p(-1, 0, 0);
  const end: IAutoMovieVector3 = p(1, 0, 0);
  const origin: IAutoMovieVector3 = p(0, 0, 0);
  const point: IAutoMovieVector3 = p(5, 5, 5);
  const squared: typeof AutoMovieEngineMath.segmentSegmentDistanceSquared =
    AutoMovieEngineMath.segmentSegmentDistanceSquared;
  TestValidator.predicate(
    "skew perpendicular gap squared",
    nclose(squared(start, end, p(0, 3, 1), p(0, 3, -1)), 9, 1e-12),
  );
  TestValidator.predicate(
    "crossing segments",
    nclose(squared(start, end, p(0, -1, 0), p(0, 1, 0)), 0, 1e-12),
  );
  TestValidator.predicate(
    "collinear endpoint gap squared",
    nclose(squared(origin, end, p(3, 0, 0), p(4, 0, 0)), 4, 1e-12),
  );
  // 2.
  TestValidator.predicate(
    "coincident collapsed segments",
    nclose(squared(point, point, point, point), 0, 1e-12),
  );

  // 3.
  const read: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistanceSquared(start, end);
  const beyond: IAutoMovieVector3 = p(4, 4, 0);
  TestValidator.predicate(
    "beyond an endpoint",
    nclose(read(beyond), 25, 1e-12),
  );
  TestValidator.predicate(
    "beside the midpoint",
    nclose(read(p(0, 0, 2)), 4, 1e-12),
  );
  TestValidator.predicate(
    "repeat the endpoint query",
    nclose(read(beyond), 25, 1e-12),
  );

  // 4.
  const collapsed: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistanceSquared(origin, origin);
  TestValidator.predicate(
    "point on the collapsed segment",
    nclose(collapsed(origin), 0, 1e-12),
  );
  for (const exponent of [-537, -250, 250]) {
    const observed: IAutoMovieVector3 = p(2 ** exponent, 0, 0);
    const expected: number = 2 ** (2 * exponent);
    // One dyadic component makes the square exactly representable.
    TestValidator.predicate(
      `exact square at 2^${exponent} metres`,
      nclose(squared(origin, origin, observed, observed), expected, 0) &&
        nclose(collapsed(observed), expected, 0),
    );
  }
  const tiny: IAutoMovieVector3 = p(2 ** -550, 0, 0);
  const large: IAutoMovieVector3 = p(2 ** 550, 0, 0);
  TestValidator.predicate(
    "2^-1100 rounds to zero",
    nclose(squared(origin, origin, tiny, tiny), 0, 0) &&
      nclose(collapsed(tiny), 0, 0),
  );
  TestValidator.predicate(
    "2^1100 exceeds binary64",
    squared(origin, origin, large, large) === Infinity &&
      collapsed(large) === Infinity,
  );
  // 5. The original segment runs along X, so the point is one metre away.
  const capturedStart: IAutoMovieVector3 = p(-1, 0, 0);
  const capturedEnd: IAutoMovieVector3 = p(1, 0, 0);
  const captured: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistanceSquared(
      capturedStart,
      capturedEnd,
    );
  capturedStart.y = 2;
  capturedEnd.y = 2;
  TestValidator.predicate(
    "preparation keeps the original segment",
    nclose(captured(p(0, -1, 0)), 1, 1e-12),
  );

  // 6. Sampled regression parity with the metre readers.
  function coordinate(pair: number, point: number): IAutoMovieVector3 {
    const value = (axis: number): number =>
      2 * AutoMovieEngineMath.seededValue(pair, point, axis) - 1;
    return { x: value(0), y: value(1), z: value(2) };
  }
  for (let pair: number = 0; pair < 200; ++pair) {
    const [a, b, c, d]: IAutoMovieVector3[] = [0, 1, 2, 3].map(
      (point: number): IAutoMovieVector3 => coordinate(pair, point),
    );
    const segment: number = AutoMovieEngineMath.segmentSegmentDistance(
      a!,
      b!,
      c!,
      d!,
    );
    const point: number = AutoMovieEngineMath.preparePointSegmentDistance(
      c!,
      d!,
    )(a!);
    TestValidator.predicate(
      `the squares agree at pair ${pair}`,
      nclose(
        AutoMovieEngineMath.segmentSegmentDistanceSquared(a!, b!, c!, d!),
        segment * segment,
        1e-12,
      ) &&
        nclose(
          AutoMovieEngineMath.preparePointSegmentDistanceSquared(c!, d!)(a!),
          point * point,
          1e-12,
        ),
    );
  }
}
