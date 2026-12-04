import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { qclose } from "../../../../test/src/support/numeric/qclose";

/**
 * A quarter or half turn uses normalized coordinates, one trig pair and one
 * scale.
 */
const TURN_ROUNDING: number = 16 * Number.EPSILON;

/**
 * `rotationBetween` is the shortest rotation turning one direction onto
 * another, regardless of their lengths; opposite directions turn half a turn
 * about an axis perpendicular to them, and `prepare` fixes the source.
 *
 * Scenarios:
 *
 * 1. +X onto +Y, from any lengths, is a quarter turn about +Z: (0, 0, sqrt(1/2),
 *    sqrt(1/2)).
 * 2. A direction onto itself or either zero direction gives the identity.
 * 3. +X onto -X turns half about +X × +Y = +Z, (0, 0, 1, 0); +Y onto -Y, whose x
 *    is small, turns half about +Y × +X = -Z, (0, 0, -1, 0).
 * 4. A prepared +X source gives the same quarter turn onto +Y, and a prepared
 *    half-length +X source still turns half about +Z onto -X.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers scaled direction turns, zero or parallel fallback, antiparallel axis choice and prepared reads.
 * @evidence contracts/development/testing.md#behavioral-verification Calls rotationBetween on typed directions and reads prepareRotationBetween with the same geometric turns from fixed sources.
 * @evidence contracts/development/testing.md#independent-expectations The positive axes define a quarter turn about +Z. A half turn uses an axis perpendicular to its source, and the written cross products determine the expected sign-equivalent quaternions. Zero and equal directions expect identity.
 */
export function test_engine_math_rotation_between(): void {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const quarter: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  };
  TestValidator.predicate(
    "a quarter turn from any lengths",
    qclose(
      AutoMovieEngineMath.rotationBetween(
        { x: 2, y: 0, z: 0 },
        { x: 0, y: 5, z: 0 },
      ),
      quarter,
      TURN_ROUNDING,
    ),
  );
  TestValidator.predicate(
    "parallel and zero directions fall back to identity",
    qclose(AutoMovieEngineMath.rotationBetween(x, x), identity, TURN_ROUNDING) &&
      qclose(AutoMovieEngineMath.rotationBetween(zero, x), identity, TURN_ROUNDING) &&
      qclose(AutoMovieEngineMath.rotationBetween(x, zero), identity, TURN_ROUNDING),
  );
  TestValidator.predicate(
    "opposite directions turn half about a perpendicular",
    qclose(
      AutoMovieEngineMath.rotationBetween(x, { x: -1, y: 0, z: 0 }),
      { x: 0, y: 0, z: 1, w: 0 },
      TURN_ROUNDING,
    ) &&
      qclose(
        AutoMovieEngineMath.rotationBetween(y, { x: 0, y: -1, z: 0 }),
        { x: 0, y: 0, z: -1, w: 0 },
        TURN_ROUNDING,
      ),
  );
  TestValidator.predicate(
    "a prepared source gives the same turn, from any length",
    qclose(AutoMovieEngineMath.prepareRotationBetween(x)(y), quarter, TURN_ROUNDING) &&
      qclose(
        AutoMovieEngineMath.prepareRotationBetween({ x: 0.5, y: 0, z: 0 })({ x: -1, y: 0, z: 0 }),
        { x: 0, y: 0, z: 1, w: 0 },
        TURN_ROUNDING,
      ),
  );
}
