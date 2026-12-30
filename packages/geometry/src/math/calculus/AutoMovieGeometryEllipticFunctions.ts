import {
  firstKind as firstKindElliptic,
  prepareJacobi as prepareJacobiElliptic,
  secondKind as secondKindElliptic,
} from "../../internal/special-functions/ellipticIntegrals";

/**
 * Complete elliptic integrals and the Jacobian elliptic functions of parameter
 * `m = k^2`, as the Cephes Math Library computes them and scipy ships it
 * (`scipy/special/cephes/ellpk.c`, `ellpe.c`, `ellpj.c` at tag v1.11.4,
 * BSD-3-Clause, "Cephes Math Library, Copyright 1984, 1987, 1989, 2000 by
 * Stephen L. Moshier", relicensed for SciPy; scipy's changes "Copyright (c)
 * 2001-2002 Enthought, Inc. 2003-2023, SciPy Developers"). Each is ported line
 * for line: the integrals by the Hastings polynomial approximations with their
 * coefficients, the functions by the arithmetic-geometric mean and its backward
 * recurrence (DLMF 22.20(ii)). Each coefficient is written as the shortest
 * decimal of the double Cephes's longer literal rounds to, the same value the C
 * compiler stores.
 */
export namespace AutoMovieGeometryEllipticFunctions {
  /**
   * The complete elliptic integral of the first kind, `K(m)` (`ellpk`, which
   * takes the complementary parameter `m1 = 1 - m`).
   *
   * @param m1 The complementary parameter, `1 - m`. At positive infinity the limit is zero.
   * @returns `K`.
   * @throws {Error} For a negative `m1`, outside the domain.
   */
  export function firstKind(m1: number): number {
    return firstKindElliptic(m1);
  }

  /**
   * The complete elliptic integral of the second kind, `E(m)` (`ellpe`).
   *
   * @param m The parameter.
   * @returns `E`.
   * @throws {Error} For `m` above 1, outside the domain.
   */
  export function secondKind(m: number): number {
    return secondKindElliptic(m);
  }

  /**
   * Prepare the Jacobian elliptic functions `sn`, `cn`, `dn` and the amplitude
   * `phi` at parameter `m` (`ellpj`).
   *
   * @param m The parameter, 0 to 1.
   * @returns A reader of the four values of an argument `u`.
   * @throws {Error} For `m` outside 0 to 1, or an arithmetic-geometric mean
   *   that does not converge in its nine terms (`SF_ERROR_OVERFLOW`).
   */
  export function prepareJacobi(m: number): (u: number) => IJacobi {
    return prepareJacobiElliptic(m);
  }

  /** The Jacobian elliptic functions at one argument. */
  export interface IJacobi {
    /** `sn(u | m)`. */
    sn: number;

    /** `cn(u | m)`. */
    cn: number;

    /** `dn(u | m)`. */
    dn: number;

    /** The amplitude `phi`, radians. */
    phi: number;
  }
}
