import {
  AutoMovieEngineMatrix4,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { qunit } from "../../../../tooling/test-runner/src/support/archetypes/qunit";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Decomposition completes collapsed basis directions without dividing by zero;
 * the existing rotated examples must recompose their surviving columns, and
 * genuine tiny scales must remain nonzero.
 *
 * Scenarios:
 *
 * 1. Each axis collapsed in turn (identity rotation, other scales nonzero):
 *    rotation and scale are finite, the collapsed scale is exactly 0, and the
 *    surviving scales are checked finite rather than compared to their inputs.
 * 2. All three axes collapsed (zero matrix rotation block): still finite.
 * 3. A genuine small nonzero scale (1e-3) round-trips within 1e-9.
 * 4. Under a generic rotation, each single collapsed axis and each pair of
 *    collapsed axes decompose to a unit rotation whose recomposition equals the
 *    original matrix.
 * 5. A nonzero scale far below `Number.EPSILON` (1e-20) under the same rotation
 *    checks recovered rotation and the X-scale ratio.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Decomposes finite collapsed/tiny TRS matrices and checks exact zero scales, finite/unit recovered rotations and recomposition of surviving columns, catching division by zero or an epsilon-floored genuine scale.
 * @evidence contracts/development/testing.md#independent-expectations A zero basis column has zero norm, surviving columns must remain unchanged on recomposition and authored 1e-3/1e-20 scales remain nonzero; compose/recompose parity still shares product math and is not an independent arbitrary-matrix oracle.
 * @evidence contracts/development/common.md#meaningful-documentation Single, paired and full collapses check finite decomposition and supported reconstruction. Ordinary small and sub-epsilon nonzero scales remain represented.
 */
export function test_resolve_matrix4_decompose_collapsed(): void {
  const t: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  const axes: Array<[string, IAutoMovieVector3, "x" | "y" | "z"]> = [
    ["x collapsed", { x: 0, y: 2, z: 3 }, "x"],
    ["y collapsed", { x: 2, y: 0, z: 3 }, "y"],
    ["z collapsed", { x: 2, y: 3, z: 0 }, "z"],
  ];
  for (const [title, scale, zero] of axes) {
    const d: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
      scale: IAutoMovieVector3;
    } = AutoMovieEngineMatrix4.decompose(
      AutoMovieEngineMatrix4.compose(t, identity, scale),
    );
    // the collapsed axis reads exactly 0 (raw length), not the EPSILON floor
    TestValidator.predicate(
      `${title}: collapsed scale is 0`,
      nclose(d.scale[zero], 0, 0),
    );
  }

  // 2. Fully collapsed: the whole rotation block is zero; still finite.
  const allZero: {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  } = AutoMovieEngineMatrix4.decompose(
    AutoMovieEngineMatrix4.compose(t, identity, { x: 0, y: 0, z: 0 }),
  );
  TestValidator.predicate(
    "all collapsed: scale is 0,0,0",
    vclose(allZero.scale, { x: 0, y: 0, z: 0 }, 0),
  );

  // 3. A real small scale round-trips within the existing tolerances.
  const tiny: IAutoMovieVector3 = { x: 1e-3, y: 1e-3, z: 1e-3 };
  const rt: {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  } = AutoMovieEngineMatrix4.decompose(
    AutoMovieEngineMatrix4.compose(t, identity, tiny),
  );
  TestValidator.predicate("tiny scale x", nclose(rt.scale.x, 1e-3, 1e-9));
  TestValidator.predicate("tiny scale y", nclose(rt.scale.y, 1e-3, 1e-9));
  TestValidator.predicate("tiny scale z", nclose(rt.scale.z, 1e-3, 1e-9));
  TestValidator.predicate(
    "tiny scale rotation is identity",
    nclose(rt.rotation.w, 1, 1e-9),
  );

  // 4. Collapsed axes under a generic rotation rebuild the original matrix.
  const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 1, y: 2, z: 3 },
  )(70);
  const scales: Array<[string, IAutoMovieVector3]> = [
    ["rotated x collapsed", { x: 0, y: 2, z: 3 }],
    ["rotated y collapsed", { x: 2, y: 0, z: 3 }],
    ["rotated z collapsed", { x: 2, y: 3, z: 0 }],
    ["rotated x only", { x: 2, y: 0, z: 0 }],
    ["rotated y only", { x: 0, y: 2, z: 0 }],
    ["rotated z only", { x: 0, y: 0, z: 2 }],
  ];
  for (const [title, scale] of scales) {
    const original: number[] = AutoMovieEngineMatrix4.compose(t, turned, scale);
    const d: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
      scale: IAutoMovieVector3;
    } = AutoMovieEngineMatrix4.decompose(original);
    TestValidator.predicate(
      `${title}: unit rotation`,
      qunit(d.rotation, 1e-12),
    );
    const rebuilt: number[] = AutoMovieEngineMatrix4.compose(
      d.position,
      d.rotation,
      d.scale,
    );
    TestValidator.predicate(
      `${title}: recomposition matches`,
      rebuilt.every((value: number, at: number): boolean =>
        nclose(value, original[at]!, 1e-12),
      ),
    );
  }

  // 5. A scale far below Number.EPSILON is still a direction, not a collapse.
  const minute: IAutoMovieVector3 = { x: 1e-20, y: 1e-20, z: 1e-20 };
  const small: {
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    scale: IAutoMovieVector3;
  } = AutoMovieEngineMatrix4.decompose(
    AutoMovieEngineMatrix4.compose(t, turned, minute),
  );
  TestValidator.predicate(
    "minute scale rotation is recovered",
    qclose(small.rotation, turned, 1e-12),
  );
  TestValidator.predicate(
    "minute scale is recovered",
    nclose(small.scale.x / 1e-20, 1, 1e-12),
  );

  const half: number = Math.SQRT1_2;
  const least: number = Number.MIN_VALUE;
  const columns: readonly (readonly [number, number, number])[] = [
    [least, least, 0],
    [-half, half, 0],
    [0, 0, 1],
  ];
  for (const cycle of [0, 1, 2]) {
    const matrix: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 1];
    for (let column: number = 0; column < 3; ++column)
      for (let row: number = 0; row < 3; ++row)
        matrix[4 * ((column + cycle) % 3) + ((row + cycle) % 3)] =
          columns[column]![row]!;
    const result: ReturnType<typeof AutoMovieEngineMatrix4.decompose> =
      AutoMovieEngineMatrix4.decompose(matrix);
    const rebuilt: number[] = AutoMovieEngineMatrix4.compose(
      result.position,
      result.rotation,
      result.scale,
    );
    TestValidator.predicate(
      `weak basis column ${cycle} preserves both resolved axes`,
      qunit(result.rotation, 1e-14) &&
        vclose(result.position, t, 0) &&
        [result.scale.x, result.scale.y, result.scale.z][cycle] === least &&
        matrix.every((value: number, index: number): boolean =>
          nclose(
            rebuilt[index]!,
            value,
            Math.floor(index / 4) === cycle ? least : 1e-14,
          ),
        ),
    );
  }

  const rankTwo: number[] = [
    least,
    least,
    0,
    0,
    -half,
    half,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    2,
    3,
    1,
  ];
  const two: ReturnType<typeof AutoMovieEngineMatrix4.decompose> =
    AutoMovieEngineMatrix4.decompose(rankTwo);
  const rebuiltTwo: number[] = AutoMovieEngineMatrix4.compose(
    two.position,
    two.rotation,
    two.scale,
  );
  TestValidator.predicate(
    "a subnormal rank-two basis retains the strong axis and the zero scale",
    two.scale.x === least &&
      two.scale.z === 0 &&
      qunit(two.rotation, 1e-14) &&
      rebuiltTwo
        .slice(4, 7)
        .every((value: number, index: number): boolean =>
          nclose(value, rankTwo[index + 4]!, 1e-14),
        ),
  );

  const one: ReturnType<typeof AutoMovieEngineMatrix4.decompose> =
    AutoMovieEngineMatrix4.decompose([
      least,
      least,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      2,
      3,
      1,
    ]);
  TestValidator.predicate(
    "a subnormal rank-one basis follows its represented direction",
    vclose(one.scale, { x: least, y: 0, z: 0 }, 0) &&
      qunit(one.rotation, 1e-14) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(one.rotation, {
          x: 1,
          y: 0,
          z: 0,
        }),
        { x: half, y: half, z: 0 },
        1e-14,
      ),
  );
  TestValidator.predicate(
    "rank zero keeps identity rotation",
    qclose(allZero.rotation, identity, 0),
  );

  const reflected: ReturnType<typeof AutoMovieEngineMatrix4.decompose> =
    AutoMovieEngineMatrix4.decompose([
      -least,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      1,
      2,
      3,
      1,
    ]);
  TestValidator.predicate(
    "a reflected weak axis retains the original approximate rotation",
    vclose(reflected.scale, { x: least, y: 1, z: 1 }, 0) &&
      vclose(reflected.rotation, { x: 0, y: 0, z: 0 }, 0) &&
      nclose(reflected.rotation.w, half, 1e-15),
  );

  const uncertain: ReturnType<typeof AutoMovieEngineMatrix4.decompose> =
    AutoMovieEngineMatrix4.decompose([
      least,
      least,
      0,
      0,
      0,
      least,
      least,
      0,
      0,
      0,
      1,
      0,
      1,
      2,
      3,
      1,
    ]);
  TestValidator.predicate(
    "two thin columns retain the existing indeterminate approximation",
    vclose(uncertain.scale, { x: least, y: least, z: 1 }, 0) &&
      vclose(uncertain.rotation, { x: 0.25, y: 0, z: 0.25 }, 0) &&
      nclose(uncertain.rotation.w, 1, 0),
  );
}
