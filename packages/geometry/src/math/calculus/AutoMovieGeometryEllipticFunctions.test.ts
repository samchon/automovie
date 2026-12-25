import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryEllipticFunctions as Elliptic } from "./AutoMovieGeometryEllipticFunctions";

describe("AutoMovieGeometryEllipticFunctions", (): void => {
  test("firstKind matches tabulated K(m), logarithmic divergence, reciprocal modulus and negative refusal", (): void => {
    assert.ok(Math.abs(Elliptic.firstKind(1) - Math.PI / 2) <= 1e-15);
    assert.ok(Math.abs(Elliptic.firstKind(0.5) - 1.8540746773013719) <= 2e-15);
    assert.ok(Math.abs(Elliptic.firstKind(0.1) - 2.5780921133481733) <= 4e-15);
    assert.equal(Elliptic.firstKind(0), Infinity);
    assert.ok(Math.abs(Elliptic.firstKind(2) - 1.31102877714606) <= 2e-15);
    assert.ok(
      Math.abs(
        Elliptic.firstKind(4) - Elliptic.firstKind(0.25) / 2,
      ) <= 1e-14,
    );
    assert.ok(Elliptic.firstKind(1e-20) > 20);
    assert.throws((): number => Elliptic.firstKind(-1e-6), /negative/);
  });

  test("secondKind matches tabulated E(m), boundary values, negative parameter and above-1 refusal", (): void => {
    assert.ok(Math.abs(Elliptic.secondKind(0) - Math.PI / 2) <= 1e-15);
    assert.equal(Elliptic.secondKind(1), 1);
    assert.ok(Math.abs(Elliptic.secondKind(0.5) - 1.3506438810476755) <= 2e-15);
    assert.ok(
      Math.abs(
        Elliptic.secondKind(-1) -
          Elliptic.secondKind(0.5) * Math.SQRT2,
      ) <= 1e-14,
    );
    assert.throws((): number => Elliptic.secondKind(1.0001), /exceeds 1/);
  });

  test("prepareJacobi satisfies elliptic identities across m in [0, 1] and refuses m outside [0, 1]", (): void => {
    for (const m of [0, 1e-12, 0.25, 0.5, 0.9, 1 - 1e-12, 1]) {
      const read = Elliptic.prepareJacobi(m);
      for (const u of [-2.3, -0.4, 0, 0.3, 1.1, 2.7]) {
        const { sn, cn, dn, phi }: Elliptic.IJacobi = read(u);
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

    const halfK: number = Elliptic.firstKind(0.5);
    const quarter: Elliptic.IJacobi = Elliptic.prepareJacobi(0.5)(halfK);
    assert.ok(Math.abs(quarter.sn - 1) <= 1e-12);
    assert.ok(Math.abs(quarter.cn) <= 1e-12);
    assert.ok(Math.abs(quarter.dn - Math.SQRT1_2) <= 1e-12);

    assert.throws((): ((u: number) => Elliptic.IJacobi) => Elliptic.prepareJacobi(-0.01), /outside 0 to 1/);
    assert.throws((): ((u: number) => Elliptic.IJacobi) => Elliptic.prepareJacobi(1.01), /outside 0 to 1/);
  });
});
