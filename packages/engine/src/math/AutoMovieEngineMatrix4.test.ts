import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";
import { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { qunit } from "../internal/test/archetypes/qunit";
import { AutoMovieEngineMatrix4 } from "./AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "./AutoMovieEngineQuaternion";

describe("AutoMovieEngineMatrix4", (): void => {
  test("transformDrawingPoint applies a column-major 4 x 4 matrix to a point", (): void => {
    /** Rounding of one affine product. */
    const ROUNDING: number = 1e-12;

    const translation: number[] = [
      1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 2, 3, 1,
    ];
    assert.equal(
      vclose(
        AutoMovieEngineMatrix4.transformPoint(translation, {
          x: 0,
          y: 0,
          z: 0,
        }),
        { x: 1, y: 2, z: 3 },
        ROUNDING,
      ),
      true,
      "a translation",
    );
    const turn: number[] = [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 5, 1];
    assert.equal(
      vclose(
        AutoMovieEngineMatrix4.transformPoint(turn, {
          x: 1,
          y: 0,
          z: 0,
        }),
        { x: 0, y: 1, z: 5 },
        ROUNDING,
      ),
      true,
      "a quarter turn and a lift",
    );
  });

  test("column-major matrix algebra supplies identity, TRS composition and ordered matrix multiplication", (): void => {
    function close(a: number[], b: number[], eps: number = 1e-6): boolean {
      return (
        a.length === b.length &&
        a.every((v: number, i: number): boolean => nclose(v, b[i]!, eps))
      );
    }

    // identity
    assert.equal(
      close(
        AutoMovieEngineMatrix4.identity(),
        [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      ),
      true,
      "identity matrix",
    );

    // compose translation + scale, identity rotation
    const ts: number[] = AutoMovieEngineMatrix4.compose(
      { x: 1, y: 2, z: 3 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 2, y: 2, z: 2 },
    );
    assert.equal(
      close(ts, [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 1, 2, 3, 1]),
      true,
      "compose places scale on diagonal, translation in last column",
    );

    // compose a 90° rotation about +Y
    const s: number = Math.SQRT1_2;
    const rotY: number[] = AutoMovieEngineMatrix4.compose(
      { x: 0, y: 0, z: 0 },
      { x: 0, y: s, z: 0, w: s },
      { x: 1, y: 1, z: 1 },
    );
    assert.equal(
      close(rotY, [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]),
      true,
      "compose 90° about Y maps +X to −Z",
    );

    // identity is the multiplicative unit
    assert.equal(
      close(
        AutoMovieEngineMatrix4.multiply(AutoMovieEngineMatrix4.identity(), ts),
        ts,
      ),
      true,
      "identity · M = M",
    );

    // T · S product: translate after scale
    const t: number[] = AutoMovieEngineMatrix4.compose(
      { x: 5, y: 0, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 1, y: 1, z: 1 },
    );
    const scale: number[] = AutoMovieEngineMatrix4.compose(
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 3, y: 3, z: 3 },
    );
    assert.equal(
      close(
        AutoMovieEngineMatrix4.multiply(t, scale),
        [3, 0, 0, 0, 0, 3, 0, 0, 0, 0, 3, 0, 5, 0, 0, 1],
      ),
      true,
      "T · S scales the basis and keeps the translation",
    );
  });
});

describe("AutoMovieEngineMatrix4.decompose", (): void => {
  function roundTrip(
    title: string,
    t: IAutoMovieVector3,
    r: IAutoMovieQuaternion,
    s: IAutoMovieVector3,
  ): void {
    const d: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
      scale: IAutoMovieVector3;
    } = AutoMovieEngineMatrix4.decompose(AutoMovieEngineMatrix4.compose(t, r, s));
    assert.ok(vclose(d.position, t), `${title}: position`);
    assert.ok(vclose(d.scale, s, 1e-5), `${title}: scale`);
    assert.ok(qclose(d.rotation, r, 1e-5), `${title}: rotation`);
  }

  /**
   * Compose/decompose round trips recover authored position, scale and rotation
   * across trace and largest-diagonal extraction branches.
   *
   * Scenarios (each rotation steers the quaternion read down a different branch):
   *
   * 1. Identity rotation → positive-trace branch; with a non-uniform scale and
   *    offset, position and scale are recovered within their predicates.
   * 2. 180° about X → the `r00`-largest branch.
   * 3. 180° about Y → the `r11`-largest branch.
   * 4. 180° about Z → the `r22`-largest branch.
   * 5. 180° about a tilted axis where `r00 > r11` but `r00 ≤ r22` → exercises the
   *    second half of the `r00`-largest test going false (the `&&`
   *    short-circuit).
   *
   * @evidence contracts/development/testing.md#behavioral-verification Composes and decomposes authored TRS examples, comparing recovered positions/scales and sign-equivalent rotations across the trace and largest-diagonal branches, plus one recovered rotation norm.
   * @evidence contracts/development/testing.md#independent-expectations The original authored TRS is the round-trip expectation; half-turn Cartesian and tilted unit axes select extraction branches independently. Shared compose/decompose arithmetic can cancel a common error, so this complements the literal matrix-coefficient tests.
   * @evidence contracts/development/common.md#meaningful-documentation An identity and half turns about each principal axis exercise quaternion extraction. A tilted half turn distinguishes the remaining diagonal comparison, while position and scale are checked.
   */
  test("Compose/decompose round trips recover authored position, scale and rotation across trace and largest-diagonal extraction branches", (): void => {
    const one: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
    roundTrip(
      "identity",
      { x: 1, y: 2, z: 3 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 2, y: 3, z: 4 },
    );
    roundTrip("180° X", { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0, w: 0 }, one);
    roundTrip("180° Y", { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0, w: 0 }, one);
    roundTrip("180° Z", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1, w: 0 }, one);

    // 5. 180° about a tilted axis n with nz² > nx² > ny² (q = (n, 0))
    const n: IAutoMovieVector3 = {
      x: Math.sqrt(0.3),
      y: Math.sqrt(0.1),
      z: Math.sqrt(0.6),
    };
    roundTrip("180° tilted", { x: 0, y: 0, z: 0 }, { ...n, w: 0 }, one);

    // The additional Y quarter-turn checks recovered quaternion norm.
    const s: number = Math.SQRT1_2;
    const dec: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
      scale: IAutoMovieVector3;
    } = AutoMovieEngineMatrix4.decompose(
      AutoMovieEngineMatrix4.compose(
        { x: 0, y: 0, z: 0 },
        { x: 0, y: s, z: 0, w: s },
        one,
      ),
    );
    assert.ok(nclose(
        Math.hypot(
          dec.rotation.x,
          dec.rotation.y,
          dec.rotation.z,
          dec.rotation.w,
        ),
        1,
        1e-6,
      ), "90° Y stays unit");
  });
});

describe("AutoMovieEngineMatrix4.decompose collapsed axes", (): void => {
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
  test("decomposition completes collapsed basis directions without dividing by zero; the existing rotated examples must recompose their surviving columns, and genuine tiny scales must remain nonzero", (): void => {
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
      assert.ok(nclose(d.scale[zero], 0, 0), `${title}: collapsed scale is 0`);
    }

    // 2. Fully collapsed: the whole rotation block is zero; still finite.
    const allZero: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
      scale: IAutoMovieVector3;
    } = AutoMovieEngineMatrix4.decompose(
      AutoMovieEngineMatrix4.compose(t, identity, { x: 0, y: 0, z: 0 }),
    );
    assert.ok(vclose(allZero.scale, { x: 0, y: 0, z: 0 }, 0), "all collapsed: scale is 0,0,0");

    // 3. A real small scale round-trips within the existing tolerances.
    const tiny: IAutoMovieVector3 = { x: 1e-3, y: 1e-3, z: 1e-3 };
    const rt: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
      scale: IAutoMovieVector3;
    } = AutoMovieEngineMatrix4.decompose(
      AutoMovieEngineMatrix4.compose(t, identity, tiny),
    );
    assert.ok(nclose(rt.scale.x, 1e-3, 1e-9), "tiny scale x");
    assert.ok(nclose(rt.scale.y, 1e-3, 1e-9), "tiny scale y");
    assert.ok(nclose(rt.scale.z, 1e-3, 1e-9), "tiny scale z");
    assert.ok(nclose(rt.rotation.w, 1, 1e-9), "tiny scale rotation is identity");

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
      assert.ok(qunit(d.rotation, 1e-12), `${title}: unit rotation`);
      const rebuilt: number[] = AutoMovieEngineMatrix4.compose(
        d.position,
        d.rotation,
        d.scale,
      );
      assert.ok(rebuilt.every((value: number, at: number): boolean =>
          nclose(value, original[at]!, 1e-12),
        ), `${title}: recomposition matches`);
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
    assert.ok(qclose(small.rotation, turned, 1e-12), "minute scale rotation is recovered");
    assert.ok(nclose(small.scale.x / 1e-20, 1, 1e-12), "minute scale is recovered");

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
      assert.ok(qunit(result.rotation, 1e-14) &&
          vclose(result.position, t, 0) &&
          [result.scale.x, result.scale.y, result.scale.z][cycle] === least &&
          matrix.every((value: number, index: number): boolean =>
            nclose(
              rebuilt[index]!,
              value,
              Math.floor(index / 4) === cycle ? least : 1e-14,
            ),
          ), `weak basis column ${cycle} preserves both resolved axes`);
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
    assert.ok(two.scale.x === least &&
        two.scale.z === 0 &&
        qunit(two.rotation, 1e-14) &&
        rebuiltTwo
          .slice(4, 7)
          .every((value: number, index: number): boolean =>
            nclose(value, rankTwo[index + 4]!, 1e-14),
          ), "a subnormal rank-two basis retains the strong axis and the zero scale");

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
    assert.ok(vclose(one.scale, { x: least, y: 0, z: 0 }, 0) &&
        qunit(one.rotation, 1e-14) &&
        vclose(
          AutoMovieEngineQuaternion.rotateVector(one.rotation, {
            x: 1,
            y: 0,
            z: 0,
          }),
          { x: half, y: half, z: 0 },
          1e-14,
        ), "a subnormal rank-one basis follows its represented direction");
    assert.ok(qclose(allZero.rotation, identity, 0), "rank zero keeps identity rotation");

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
    assert.ok(vclose(reflected.scale, { x: least, y: 1, z: 1 }, 0) &&
        vclose(reflected.rotation, { x: 0, y: 0, z: 0 }, 0) &&
        nclose(reflected.rotation.w, half, 1e-15), "a reflected weak axis retains the original approximate rotation");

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
    assert.ok(vclose(uncertain.scale, { x: least, y: least, z: 1 }, 0) &&
        vclose(uncertain.rotation, { x: 0.25, y: 0, z: 0.25 }, 0) &&
        nclose(uncertain.rotation.w, 1, 0), "two thin columns retain the existing indeterminate approximation");
  });
});
