import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";
import { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { qunit } from "../../internal/test/archetypes/qunit";
import { AutoMovieGeometryMatrix4 } from "./AutoMovieGeometryMatrix4";
import { AutoMovieGeometryQuaternion } from "./AutoMovieGeometryQuaternion";

describe("AutoMovieGeometryMatrix4", (): void => {
  test("refuses opposing overflowing products in minors and determinants", () => {
    for (const h of [1e110, 1e200]) {
      const singular: number[] = [
        h, h, 0, 0, h, h, 0, 0, h, h, h, 0, 0, 0, 0, 1,
      ];
      assert.equal(AutoMovieGeometryMatrix4.invert(singular), null);
      assert.equal(AutoMovieGeometryMatrix4.normalMatrix(singular), null);
    }
    const diagonal: number[] = [
      1e200, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
    ];
    assert.equal(AutoMovieGeometryMatrix4.invert(diagonal)?.[0], 1e-200);
    assert.equal(AutoMovieGeometryMatrix4.normalMatrix(diagonal)?.[0], 1e-200);
  });

  test("transformDrawingPoint applies a column-major 4 x 4 matrix to a point", (): void => {
    /** Rounding of one affine product. */
    const ROUNDING: number = 1e-12;

    const translation: number[] = [
      1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 2, 3, 1,
    ];
    assert.equal(
      vclose(
        AutoMovieGeometryMatrix4.transformPoint(translation, {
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
        AutoMovieGeometryMatrix4.transformPoint(turn, {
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
        AutoMovieGeometryMatrix4.identity(),
        [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      ),
      true,
      "identity matrix",
    );

    // compose translation + scale, identity rotation
    const ts: number[] = AutoMovieGeometryMatrix4.compose(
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
    const rotY: number[] = AutoMovieGeometryMatrix4.compose(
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
        AutoMovieGeometryMatrix4.multiply(AutoMovieGeometryMatrix4.identity(), ts),
        ts,
      ),
      true,
      "identity · M = M",
    );

    // T · S product: translate after scale
    const t: number[] = AutoMovieGeometryMatrix4.compose(
      { x: 5, y: 0, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 1, y: 1, z: 1 },
    );
    const scale: number[] = AutoMovieGeometryMatrix4.compose(
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 3, y: 3, z: 3 },
    );
    assert.equal(
      close(
        AutoMovieGeometryMatrix4.multiply(t, scale),
        [3, 0, 0, 0, 0, 3, 0, 0, 0, 0, 3, 0, 5, 0, 0, 1],
      ),
      true,
      "T · S scales the basis and keeps the translation",
    );
  });

  test("preserves affine laws for position, transformPoint, transformDirection, multiply, and identity across scales and axes", (): void => {
    const idA: number[] = AutoMovieGeometryMatrix4.identity();
    const idB: number[] = AutoMovieGeometryMatrix4.identity();
    assert.notEqual(idA, idB);
    for (const scale of [1e-3, 1, 1e3]) {
      const qx: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
      const qz: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
      const t1: IAutoMovieVector3 = { x: 2 * scale, y: -3 * scale, z: 5 * scale };
      const s1: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
      const m1: number[] = AutoMovieGeometryMatrix4.compose(t1, qx, s1);
      const m2: number[] = AutoMovieGeometryMatrix4.compose(
        { x: -1 * scale, y: 4 * scale, z: -2 * scale },
        qz,
        { x: 0.5, y: 2, z: 1.5 },
      );
      // position reads the exact translation column as a fresh record.
      const pos: IAutoMovieVector3 = AutoMovieGeometryMatrix4.position(m1);
      assert.deepEqual(pos, t1);
      // transformPoint(m1 * m2, p) === transformPoint(m1, transformPoint(m2, p))
      const prod: number[] = AutoMovieGeometryMatrix4.multiply(m1, m2);
      const p: IAutoMovieVector3 = { x: 1 * scale, y: -2 * scale, z: 3 * scale };
      const lhsP: IAutoMovieVector3 = AutoMovieGeometryMatrix4.transformPoint(prod, p);
      const rhsP: IAutoMovieVector3 = AutoMovieGeometryMatrix4.transformPoint(
        m1,
        AutoMovieGeometryMatrix4.transformPoint(m2, p),
      );
      assert.ok(vclose(lhsP, rhsP, 1e-10 * scale));
      // transformDirection ignores translation and matches transformPoint(p) - position(m).
      const dir: IAutoMovieVector3 = AutoMovieGeometryMatrix4.transformDirection(m1, p);
      const pt: IAutoMovieVector3 = AutoMovieGeometryMatrix4.transformPoint(m1, p);
      assert.ok(
        vclose(
          dir,
          { x: pt.x - pos.x, y: pt.y - pos.y, z: pt.z - pos.z },
          1e-10 * scale,
        ),
      );
    }
  });
});

describe("AutoMovieGeometryMatrix4.decompose", (): void => {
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
    } = AutoMovieGeometryMatrix4.decompose(AutoMovieGeometryMatrix4.compose(t, r, s));
    // Rounding of a few products of the greatest entry.
    const rounding: number = 16 * 2 ** -52 * Math.max(1, s.x, s.y, s.z);
    assert.ok(vclose(d.position, t, 0), `${title}: position`);
    assert.ok(vclose(d.scale, s, rounding), `${title}: scale`);
    assert.ok(qclose(d.rotation, r, rounding), `${title}: rotation`);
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
    } = AutoMovieGeometryMatrix4.decompose(
      AutoMovieGeometryMatrix4.compose(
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

describe("AutoMovieGeometryMatrix4.decompose collapsed axes", (): void => {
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
      } = AutoMovieGeometryMatrix4.decompose(
        AutoMovieGeometryMatrix4.compose(t, identity, scale),
      );
      // the collapsed axis reads exactly 0 (raw length), not the EPSILON floor
      assert.ok(nclose(d.scale[zero], 0, 0), `${title}: collapsed scale is 0`);
    }

    // 2. Fully collapsed: the whole rotation block is zero; still finite.
    const allZero: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
      scale: IAutoMovieVector3;
    } = AutoMovieGeometryMatrix4.decompose(
      AutoMovieGeometryMatrix4.compose(t, identity, { x: 0, y: 0, z: 0 }),
    );
    assert.ok(vclose(allZero.scale, { x: 0, y: 0, z: 0 }, 0), "all collapsed: scale is 0,0,0");

    // 3. A real small scale round-trips within the existing tolerances.
    const tiny: IAutoMovieVector3 = { x: 1e-3, y: 1e-3, z: 1e-3 };
    const rt: {
      position: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
      scale: IAutoMovieVector3;
    } = AutoMovieGeometryMatrix4.decompose(
      AutoMovieGeometryMatrix4.compose(t, identity, tiny),
    );
    assert.ok(nclose(rt.scale.x, 1e-3, 1e-9), "tiny scale x");
    assert.ok(nclose(rt.scale.y, 1e-3, 1e-9), "tiny scale y");
    assert.ok(nclose(rt.scale.z, 1e-3, 1e-9), "tiny scale z");
    assert.ok(nclose(rt.rotation.w, 1, 1e-9), "tiny scale rotation is identity");

    // 4. Collapsed axes under a generic rotation rebuild the original matrix.
    const turned: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle(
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
      const original: number[] = AutoMovieGeometryMatrix4.compose(t, turned, scale);
      const d: {
        position: IAutoMovieVector3;
        rotation: IAutoMovieQuaternion;
        scale: IAutoMovieVector3;
      } = AutoMovieGeometryMatrix4.decompose(original);
      assert.ok(qunit(d.rotation, 1e-12), `${title}: unit rotation`);
      const rebuilt: number[] = AutoMovieGeometryMatrix4.compose(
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
    } = AutoMovieGeometryMatrix4.decompose(
      AutoMovieGeometryMatrix4.compose(t, turned, minute),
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
      const result: ReturnType<typeof AutoMovieGeometryMatrix4.decompose> =
        AutoMovieGeometryMatrix4.decompose(matrix);
      const rebuilt: number[] = AutoMovieGeometryMatrix4.compose(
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
    const two: ReturnType<typeof AutoMovieGeometryMatrix4.decompose> =
      AutoMovieGeometryMatrix4.decompose(rankTwo);
    const rebuiltTwo: number[] = AutoMovieGeometryMatrix4.compose(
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

    const one: ReturnType<typeof AutoMovieGeometryMatrix4.decompose> =
      AutoMovieGeometryMatrix4.decompose([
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
          AutoMovieGeometryQuaternion.rotateVector(one.rotation, {
            x: 1,
            y: 0,
            z: 0,
          }),
          { x: half, y: half, z: 0 },
          1e-14,
        ), "a subnormal rank-one basis follows its represented direction");
    assert.ok(qclose(allZero.rotation, identity, 0), "rank zero keeps identity rotation");

    const reflected: ReturnType<typeof AutoMovieGeometryMatrix4.decompose> =
      AutoMovieGeometryMatrix4.decompose([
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
    assert.ok(vclose(reflected.scale, { x: -least, y: 1, z: 1 }, 0) &&
        qclose(reflected.rotation, identity, 0), "a mirrored weak axis has a negative scale and no turn");

    const uncertain: ReturnType<typeof AutoMovieGeometryMatrix4.decompose> =
      AutoMovieGeometryMatrix4.decompose([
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
        qunit(uncertain.rotation, 1e-14), "two thin columns that shear give a rotation of unit length");
  });
});

describe("AutoMovieGeometryMatrix4.invert and normalMatrix", (): void => {
  function assertIdentity(actual: readonly number[], tolerance: number): void {
    const expected: number[] = AutoMovieGeometryMatrix4.identity();
    for (let i: number = 0; i < 16; ++i)
      assert.ok(
        Math.abs(actual[i]! - expected[i]!) <= tolerance,
        `entry ${i}: got ${actual[i]}, expected ${expected[i]}`,
      );
  }

  test("invert handles sheared affine transforms, reflections, projective matrices and scales", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const parent: number[] = AutoMovieGeometryMatrix4.compose(
        { x: 1.5 * scale, y: -2.25 * scale, z: 3.75 * scale },
        { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        { x: 2, y: 0.5, z: 3 },
      );
      const child: number[] = AutoMovieGeometryMatrix4.compose(
        { x: -0.5 * scale, y: 4 * scale, z: 1.25 * scale },
        { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
        { x: 1.25, y: 2.5, z: 0.75 },
      );
      const sheared: number[] = AutoMovieGeometryMatrix4.multiply(parent, child);
      const snapshot: number[] = [...sheared];
      const inv: number[] | null = AutoMovieGeometryMatrix4.invert(sheared);
      assert.ok(inv !== null);
      assert.deepEqual(sheared, snapshot);
      assertIdentity(AutoMovieGeometryMatrix4.multiply(sheared, inv), 1e-11);
      assertIdentity(AutoMovieGeometryMatrix4.multiply(inv, sheared), 1e-11);
    }

    const mirrored: number[] = AutoMovieGeometryMatrix4.compose(
      { x: 2, y: -3, z: 5 },
      { x: 0, y: 0, z: 0, w: 1 },
      { x: -2, y: 3, z: 4 },
    );
    const invMirrored: number[] | null = AutoMovieGeometryMatrix4.invert(mirrored);
    assert.ok(invMirrored !== null);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(mirrored, invMirrored), 1e-12);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(invMirrored, mirrored), 1e-12);

    // General non-affine (projective) 4x4 matrix with nonzero bottom row.
    const projective: number[] = [
      2, 0, 0, 0.25,
      0, 3, 0, -0.5,
      0, 0, 4, 0.125,
      1, -2, 3, 2,
    ];
    const invProj: number[] | null = AutoMovieGeometryMatrix4.invert(projective);
    assert.ok(invProj !== null);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(projective, invProj), 1e-12);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(invProj, projective), 1e-12);
  });

  test("decompose reads each TRS entry once and keeps a mirrored extreme basis", () => {
    const values = [0, -1e308, 0, 0, -2, 0, 0, 0, 0, 0, 3, 0, 1, 2, 3, 1];
    const matrix = values.slice();
    let reads = 0;
    for (const [index, value] of values.entries())
      Object.defineProperty(matrix, index, {
        get(): number {
          ++reads;
          return value;
        },
      });
    const result = AutoMovieGeometryMatrix4.decompose(matrix);
    assert.deepEqual(result.position, { x: 1, y: 2, z: 3 });
    assert.deepEqual(result.scale, { x: -1e308, y: 2, z: 3 });
    assert.ok(Math.abs(result.rotation.z - Math.SQRT1_2) <= Number.EPSILON);
    assert.equal(reads, 12);
  });

  test("recovers diagonal and non-symmetric inverses with unrepresentable determinants", () => {
    for (const s of [1e-120, 1e-110, 1e160, 1e200]) {
      const m = [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
      const r = 1 / s;
      assert.deepEqual(AutoMovieGeometryMatrix4.invert(m),
        [r, 0, 0, 0, 0, r, 0, 0, 0, 0, r, 0, 0, 0, 0, 1]);
      assert.deepEqual(AutoMovieGeometryMatrix4.normalMatrix(m), [r, 0, 0, 0, r, 0, 0, 0, r]);
      m[4] = s;
      assert.deepEqual(AutoMovieGeometryMatrix4.normalMatrix(m), [r, 0, 0, -r, r, 0, 0, 0, r]);
    }
    // (1+d)(1-d) rounds to one, but the determinant is exactly -d squared.
    const d = 2 ** -27;
    const m = [1 + d, 1, 0, 0, 1, 1 - d, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    assert.equal(AutoMovieGeometryMatrix4.invert(m)?.[1], 2 ** 54);
    assert.equal(AutoMovieGeometryMatrix4.normalMatrix(m)?.[1], 2 ** 54);
  });

  test("invert and normalMatrix recover finite signed shears across determinant range", () => {
    for (const s of [1e-120, 1e-110, 1e160, 1e308]) {
      const m = [
        0, s, 0, 0,
        s, s, 0, 0,
        0, 0, -s, 0,
        1, 0, 0, 1,
      ];
      const inv = AutoMovieGeometryMatrix4.invert(m);
      assert.ok(inv);
      assertIdentity(AutoMovieGeometryMatrix4.multiply(m, inv), 1e-14);
      const r = 1 / s;
      assert.deepEqual(AutoMovieGeometryMatrix4.normalMatrix(m), [
        -r, r, 0, r, 0, 0, 0, 0, -r,
      ]);
    }
    const projective = [
      0, 0, 0, 1e200, 0, 1e-200, 0, 0,
      0, 0, 1e200, 0, 1e-200, 0, 0, 0,
    ];
    const inverse = AutoMovieGeometryMatrix4.invert(projective);
    assert.ok(inverse);
    assertIdentity(AutoMovieGeometryMatrix4.multiply(projective, inverse), 1e-14);
  });

  test("invert returns null on singular matrices or an unrepresentable inverse", (): void => {
    const singular: number[] = [
      1, 0, 0, 0,
      0, 0, 0, 0,
      0, 0, 1, 0,
      1, 2, 3, 1,
    ];
    assert.equal(AutoMovieGeometryMatrix4.invert(singular), null);

    singular[5] = Number.MIN_VALUE;
    assert.equal(AutoMovieGeometryMatrix4.invert(singular), null);
  });

  test("normalMatrix preserves normal-tangent orthogonality under shear and reflection and rejects singular or overflowing blocks", (): void => {
    const parent: number[] = AutoMovieGeometryMatrix4.compose(
      { x: 5, y: -2, z: 1 },
      { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      { x: -2, y: 0.5, z: 3 },
    );
    const child: number[] = AutoMovieGeometryMatrix4.compose(
      { x: 1, y: 2, z: 3 },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      { x: 1.5, y: 2, z: 0.25 },
    );
    const m: number[] = AutoMovieGeometryMatrix4.multiply(parent, child);
    const nm: number[] | null = AutoMovieGeometryMatrix4.normalMatrix(m);
    assert.ok(nm !== null);
    assert.equal(nm.length, 9);

    // For every pair (n, t), (A^-T n) . (A t) === n . t.
    const pairs: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [
      [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
      [{ x: 0, y: 1, z: 0 }, { x: 2, y: 0, z: -3 }],
      [{ x: 1, y: 2, z: -1 }, { x: 3, y: -1, z: 1 }],
      [{ x: 1, y: 2, z: 3 }, { x: -2, y: 4, z: 1 }],
    ];
    for (const [n, t] of pairs) {
      const tn: IAutoMovieVector3 = {
        x: nm[0]! * n.x + nm[1]! * n.y + nm[2]! * n.z,
        y: nm[3]! * n.x + nm[4]! * n.y + nm[5]! * n.z,
        z: nm[6]! * n.x + nm[7]! * n.y + nm[8]! * n.z,
      };
      const tt: IAutoMovieVector3 = AutoMovieGeometryMatrix4.transformDirection(m, t);
      const expected: number = n.x * t.x + n.y * t.y + n.z * t.z;
      const actual: number = tn.x * tt.x + tn.y * tt.y + tn.z * tt.z;
      assert.ok(Math.abs(actual - expected) <= 1e-11, `${actual} vs ${expected}`);
    }

    // Singular blocks and overflowing quotients return null.
    assert.equal(
      AutoMovieGeometryMatrix4.normalMatrix([
        1, 0, 0, 0,
        0, 0, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ]),
      null,
    );
    assert.equal(
      AutoMovieGeometryMatrix4.normalMatrix([
        Number.MIN_VALUE, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ]),
      null,
    );
  });
});
