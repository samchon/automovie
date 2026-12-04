import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { vclose } from "../../../../test/src/support/numeric/vclose";

/**
 * `rotateVectorInto` writes the rotated vector into the caller's record.
 *
 * Scenarios:
 *
 * 1. A caller-normalized +Z quarter turn maps (1, 2, 3) to (-2, 1, 3).
 * 2. A +Z half turn recovers a finite X and preserves a subnormal Z.
 * 3. Separate and aliased destinations retain identity and exact parity.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers caller normalization, frame direction, overflow recovery and write ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Both public rotations run on two typed vector fixtures. Each caller-owned write is checked through the returned record, with separate and aliased destinations.
 * @evidence contracts/development/testing.md#independent-expectations A +Z quarter turn sends +X to +Y and +Y to -X. The 1e-12 absolute bound allows rounding of the normalized half-angle components and the scalar operations on inputs of magnitude at most three. An exact +Z half turn negates X and Y and preserves Z even when twice X overflows. Object.is checks the separate contract of componentwise parity with the allocating entry.
 */
export function test_engine_math_rotate_vector_into(): void {
  const quarterTurn: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.normalize({ x: 0, y: 0, z: 2, w: 2 });
  const halfTurn: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
  const large: number = 1e308;
  const subnormal: number = Number.MIN_VALUE;
  const out: IAutoMovieVector3 = { x: 9, y: 9, z: 9 };

  for (const { label, q, v, expected, tolerance } of [
    {
      label: "quarter turn",
      q: quarterTurn,
      v: { x: 1, y: 2, z: 3 },
      expected: { x: -2, y: 1, z: 3 },
      tolerance: 1e-12,
    },
    {
      label: "half turn with overflow recovery",
      q: halfTurn,
      v: { x: large, y: 0, z: subnormal },
      expected: { x: -large, y: 0, z: subnormal },
      tolerance: 0,
    },
  ]) {
    const original: IAutoMovieVector3 = { ...v };
    const fresh: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      q,
      v,
    );
    const alias: IAutoMovieVector3 = { ...v };
    for (const target of [out, alias]) {
      const inPlace: boolean = target === alias;
      const name: string = `${label} into ${inPlace ? "the input" : "a separate record"}`;
      const result: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVectorInto(
          q,
          inPlace ? alias : v,
          target,
        );
      TestValidator.predicate(
        `${name} returns the destination`,
        result === target,
      );
      TestValidator.predicate(
        `${name} matches the geometric result`,
        vclose(result, expected, tolerance),
      );
      TestValidator.predicate(
        `${name} matches the fresh record componentwise`,
        Object.is(result.x, fresh.x) &&
          Object.is(result.y, fresh.y) &&
          Object.is(result.z, fresh.z),
      );
    }
    TestValidator.predicate(
      `${label} leaves the separate input intact`,
      vclose(v, original, 0),
    );
  }
}
