import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryEllipticFunctions } from "./AutoMovieGeometryEllipticFunctions";

describe("AutoMovieGeometryEllipticFunctions", (): void => {
  test("keeps Jacobi limits and periodic identities at large signed arguments", () => {
    const limit = AutoMovieGeometryEllipticFunctions.prepareJacobi(1);
    for (const u of [-1000, -720, -400, 400, 720, 1000]) {
      const { sn, cn, dn, phi } = limit(u);
      assert.equal(sn, Math.sign(u));
      assert.equal(phi, Math.sign(u) * Math.PI / 2);
      assert.equal(cn, dn);
      assert.ok(cn >= 0 && cn < 1e-170);
      if (Math.abs(u) <= 720) assert.ok(cn > 0);
      for (const m of [1 - 1e-11, 1 - Number.EPSILON / 2]) {
        const value = AutoMovieGeometryEllipticFunctions.prepareJacobi(m)(u);
        assert.ok(Math.abs(value.sn * value.sn + value.cn * value.cn - 1) < 1e-14);
        assert.ok(Math.abs(m * value.sn * value.sn + value.dn * value.dn - 1) < 1e-10);
      }
    }
  });

  test("firstKind matches tabulated K(m), logarithmic divergence, reciprocal modulus and negative refusal", (): void => {
    assert.ok(Math.abs(AutoMovieGeometryEllipticFunctions.firstKind(1) - Math.PI / 2) <= 1e-15);
    assert.ok(Math.abs(AutoMovieGeometryEllipticFunctions.firstKind(0.5) - 1.8540746773013719) <= 2e-15);
    assert.ok(Math.abs(AutoMovieGeometryEllipticFunctions.firstKind(0.1) - 2.5780921133481733) <= 4e-15);
    assert.equal(AutoMovieGeometryEllipticFunctions.firstKind(0), Infinity);
    assert.equal(AutoMovieGeometryEllipticFunctions.firstKind(Infinity), 0);
    assert.ok(AutoMovieGeometryEllipticFunctions.firstKind(Number.MAX_VALUE) > 0);
    assert.ok(Math.abs(AutoMovieGeometryEllipticFunctions.firstKind(2) - 1.31102877714606) <= 2e-15);
    assert.ok(
      Math.abs(
        AutoMovieGeometryEllipticFunctions.firstKind(4) - AutoMovieGeometryEllipticFunctions.firstKind(0.25) / 2,
      ) <= 1e-14,
    );
    assert.ok(AutoMovieGeometryEllipticFunctions.firstKind(1e-20) > 20);
    assert.throws((): number => AutoMovieGeometryEllipticFunctions.firstKind(-1e-6), /negative/);
  });

  test("secondKind matches tabulated E(m), boundary values, negative parameter and above-1 refusal", (): void => {
    assert.ok(Math.abs(AutoMovieGeometryEllipticFunctions.secondKind(0) - Math.PI / 2) <= 1e-15);
    assert.equal(AutoMovieGeometryEllipticFunctions.secondKind(1), 1);
    assert.ok(Math.abs(AutoMovieGeometryEllipticFunctions.secondKind(0.5) - 1.3506438810476755) <= 2e-15);
    assert.ok(
      Math.abs(
        AutoMovieGeometryEllipticFunctions.secondKind(-1) -
          AutoMovieGeometryEllipticFunctions.secondKind(0.5) * Math.SQRT2,
      ) <= 1e-14,
    );
    assert.throws((): number => AutoMovieGeometryEllipticFunctions.secondKind(1.0001), /exceeds 1/);
  });

  test("prepareJacobi satisfies elliptic identities across m in [0, 1] and refuses m outside [0, 1]", (): void => {
    for (const m of [0, 1e-12, 0.25, 0.5, 0.9, 1 - 1e-12, 1]) {
      const read = AutoMovieGeometryEllipticFunctions.prepareJacobi(m);
      for (const u of [-2.3, -0.4, 0, 0.3, 1.1, 2.7]) {
        const { sn, cn, dn, phi }: AutoMovieGeometryEllipticFunctions.IJacobi = read(u);
        assert.ok(Number.isFinite(sn) && Number.isFinite(cn) && Number.isFinite(dn) && Number.isFinite(phi));
        assert.ok(Math.abs(sn * sn + cn * cn - 1) <= 1e-12, `sn^2+cn^2 at m=${m}, u=${u}`);
        assert.ok(Math.abs(dn * dn + m * sn * sn - 1) <= 1e-12, `dn^2+m*sn^2 at m=${m}, u=${u}`);
        if (u === 0) {
          assert.ok(Math.abs(sn) <= 1e-15);
          assert.ok(Math.abs(cn - 1) <= 1e-15);
          assert.ok(Math.abs(dn - 1) <= 1e-15);
        }
      }
    }

    const halfK: number = AutoMovieGeometryEllipticFunctions.firstKind(0.5);
    const quarter: AutoMovieGeometryEllipticFunctions.IJacobi = AutoMovieGeometryEllipticFunctions.prepareJacobi(0.5)(halfK);
    assert.ok(Math.abs(quarter.sn - 1) <= 1e-12);
    assert.ok(Math.abs(quarter.cn) <= 1e-12);
    assert.ok(Math.abs(quarter.dn - Math.SQRT1_2) <= 1e-12);

    assert.throws((): ((u: number) => AutoMovieGeometryEllipticFunctions.IJacobi) => AutoMovieGeometryEllipticFunctions.prepareJacobi(-0.01), /outside 0 to 1/);
    assert.throws((): ((u: number) => AutoMovieGeometryEllipticFunctions.IJacobi) => AutoMovieGeometryEllipticFunctions.prepareJacobi(1.01), /outside 0 to 1/);
  });

  test("agrees with independent AGM reference, Legendre relation, and single-AGM prepared reuse", (): void => {
    const agmKE = (m: number): { readonly K: number; readonly E: number } => {
      let a = 1;
      let b = Math.sqrt(1 - m);
      let c = Math.sqrt(m);
      let sum = c * c;
      let power = 1;
      for (let i = 0; i < 32 && Math.abs(c) > 1e-16 * a; ++i) {
        const nextA = 0.5 * (a + b);
        const nextB = Math.sqrt(a * b);
        c = 0.5 * (a - b);
        power *= 2;
        sum += power * c * c;
        a = nextA;
        b = nextB;
      }
      const K = Math.PI / (2 * a);
      const E = K * (1 - 0.5 * sum);
      return { K, E };
    };

    for (const m of [1e-12, 1e-8, 1e-4, 0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 1 - 1e-4, 1 - 1e-8, 1 - 1e-12]) {
      const m1 = 1 - m;
      const ref = agmKE(m);
      const gotK = AutoMovieGeometryEllipticFunctions.firstKind(m1);
      const gotE = AutoMovieGeometryEllipticFunctions.secondKind(m);
      assert.ok(Math.abs(gotK - ref.K) <= 1e-13 * ref.K, `K(${m}): got=${gotK} ref=${ref.K}`);
      assert.ok(Math.abs(gotE - ref.E) <= 1e-13 * ref.E, `E(${m}): got=${gotE} ref=${ref.E}`);
      // Legendre's relation: E(m) K(1 - m) + E(1 - m) K(m) - K(m) K(1 - m) = pi / 2.
      const gotKm1 = AutoMovieGeometryEllipticFunctions.firstKind(m);
      const gotEm1 = AutoMovieGeometryEllipticFunctions.secondKind(m1);
      const legendre = gotE * gotKm1 + gotEm1 * gotK - gotK * gotKm1;
      assert.ok(Math.abs(legendre - Math.PI / 2) <= 1e-12 * Math.max(1, gotK * gotKm1), `Legendre at m=${m}: ${legendre}`);
    }
    for (const neg of [-10, -2.5, -0.5, -1e-4]) {
      const mu = -neg / (1 - neg);
      const expected = Math.sqrt(1 - neg) * agmKE(mu).E;
      assert.ok(Math.abs(AutoMovieGeometryEllipticFunctions.secondKind(neg) - expected) <= 1e-13 * expected, `E(${neg})`);
    }

    // prepareJacobi runs AGM Math.sqrt once at preparation and zero times on ordinary u probes.
    const realSqrt = Math.sqrt;
    let sqrtCalls = 0;
    Math.sqrt = (x: number): number => {
      ++sqrtCalls;
      return realSqrt(x);
    };
    try {
      const read = AutoMovieGeometryEllipticFunctions.prepareJacobi(0.5);
      const prepSqrts = sqrtCalls;
      assert.ok(prepSqrts >= 3, `expected AGM sqrt calls during prepare, got ${prepSqrts}`);
      sqrtCalls = 0;
      const samples: AutoMovieGeometryEllipticFunctions.IJacobi[] = [];
      for (let i = 0; i < 32; ++i) {
        const u = -1.2 + (2.4 * i) / 31;
        const val = read(u);
        samples.push(val);
        assert.ok(Math.abs(val.sn - Math.sin(val.phi)) <= 1e-14);
        assert.ok(Math.abs(val.cn - Math.cos(val.phi)) <= 1e-14);
      }
      assert.equal(sqrtCalls, 0);
      // Fresh preparation matches prepared probes identically.
      const fresh = AutoMovieGeometryEllipticFunctions.prepareJacobi(0.5);
      for (let i = 0; i < 32; ++i)
        assert.deepEqual(fresh(-1.2 + (2.4 * i) / 31), samples[i]);
    } finally {
      Math.sqrt = realSqrt;
    }

    // Dense check across small-m asymptotic, interior, and near-1 regimes.
    for (const m of [0, 1e-12, 5e-10, 1e-8, 0.3, 0.7, 1 - 1e-9, 1 - 1e-11, 1]) {
      const read = AutoMovieGeometryEllipticFunctions.prepareJacobi(m);
      for (const u of [-4.5, -1.7, -0.25, 0.25, 1.7, 4.5]) {
        const v = read(u);
        assert.ok(Math.abs(v.sn * v.sn + v.cn * v.cn - 1) <= 1e-12);
        assert.ok(Math.abs(v.dn * v.dn + m * v.sn * v.sn - 1) <= 1e-10);
      }
    }
  });
});
