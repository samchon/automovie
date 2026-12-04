import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * `AutoMovieEngineQuaternion.rotateVector` gives a non-finite input the direct
 * formula's IEEE 754 result instead of recursing on it until the stack
 * overflows: its overflow recovery rescales only finite inputs, since no
 * rescaling makes a NaN or an infinity finite.
 *
 * Scenarios:
 *
 * 1. A quaternion with a NaN component returns, every component NaN: each
 *    output sums a product with that component.
 * 2. A vector with an infinite x returns, every component NaN: the half-angle
 *    quaternion of 30 degrees about Y has zero x and z, and each output sums a
 *    product `0 · ∞`.
 * 3. A finite vector that overflows the direct product is still recovered: a
 *    half turn about Y of `(MAX_VALUE, 0, 0)` is `(-MAX_VALUE, 0, 0)`.
 */
export function test_engine_math_quaternion_non_finite(): void {
  function rotated(
    q: IAutoMovieQuaternion,
    v: IAutoMovieVector3,
  ): IAutoMovieVector3 | Error {
    try {
      return AutoMovieEngineQuaternion.rotateVector(q, v);
    } catch (error: unknown) {
      return error instanceof Error ? error : new Error(String(error));
    }
  }
  function unknown(result: IAutoMovieVector3 | Error): boolean {
    return (
      !(result instanceof Error) &&
      Number.isNaN(result.x) &&
      Number.isNaN(result.y) &&
      Number.isNaN(result.z)
    );
  }
  const aboutY: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const turn: IAutoMovieQuaternion = aboutY(30);

  // 1.
  TestValidator.predicate(
    "a NaN quaternion returns NaN",
    unknown(rotated({ ...turn, x: NaN }, { x: 1, y: 2, z: 3 })),
  );

  // 2.
  TestValidator.predicate(
    "an infinite vector returns the direct formula's NaN",
    unknown(rotated(turn, { x: Infinity, y: 0, z: 0 })),
  );

  // 3.
  const half: IAutoMovieQuaternion = aboutY(180);
  const far: IAutoMovieVector3 | Error = rotated(half, {
    x: Number.MAX_VALUE,
    y: 0,
    z: 0,
  });
  TestValidator.predicate(
    "a finite overflow is still recovered",
    !(far instanceof Error) && far.x === -Number.MAX_VALUE,
  );
}
