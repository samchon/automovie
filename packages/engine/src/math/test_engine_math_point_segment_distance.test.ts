import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * The prepared point reader measures distance to a closed segment.
 *
 * Scenarios:
 *
 * 1. A point above the middle of a segment on the x axis is 1 away.
 * 2. A point past an endpoint measures to that endpoint: (3, 0, 0) is 2 from the
 *    segment (-1..1).
 * 3. Coincident endpoints give the point distance: (0, 3, 4) is 5.
 * 4. A point (3, 4, 0) is 5 from the same collapsed segment.
 * 5. Editing the endpoint records after preparation leaves the reader's
 *    segment fixed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers perpendicular interior projection, clamping to an endpoint and coincident endpoints.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public distance reader on typed endpoints and reuses it on different points and after the caller edits the endpoints.
 * @evidence contracts/development/testing.md#independent-expectations The axial fixtures give a perpendicular distance of one and an endpoint gap of two. Both collapsed fixtures reduce to a 3-4-5 point distance.
 */
export function test_engine_math_point_segment_distance(): void {
  const a: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const b: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const read: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistance(a, b);
  TestValidator.predicate(
    "interior",
    nclose(read({ x: 0, y: 1, z: 0 }), 1, 1e-12),
  );
  TestValidator.predicate(
    "past end",
    nclose(read({ x: 3, y: 0, z: 0 }), 2, 1e-12),
  );
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const collapsed: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMath.preparePointSegmentDistance(origin, origin);
  TestValidator.predicate(
    "degenerate",
    nclose(collapsed({ x: 0, y: 3, z: 4 }), 5, 1e-12),
  );
  TestValidator.predicate(
    "collapsed segment",
    nclose(collapsed({ x: 3, y: 4, z: 0 }), 5, 1e-12),
  );
  a.y = -2;
  b.y = -2;
  TestValidator.predicate(
    "preparation keeps the original segment",
    nclose(read({ x: 0, y: 1, z: 0 }), 1, 1e-12),
  );
}
