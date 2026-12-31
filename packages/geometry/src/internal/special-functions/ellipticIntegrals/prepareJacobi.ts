import type { AutoMovieGeometryEllipticFunctions } from "../../../math/calculus/AutoMovieGeometryEllipticFunctions";
import { asinBinary64 } from "../../binary64/binary64Operations/asinBinary64";
import { atanBinary64 } from "../../binary64/binary64Operations/atanBinary64";
import { cosBinary64 } from "../../binary64/binary64Operations/cosBinary64";
import { expBinary64 } from "../../binary64/binary64Operations/expBinary64";
import { sinBinary64 } from "../../binary64/binary64Operations/sinBinary64";
import { writeSineCosine } from "../../binary64/binary64Operations/writeSineCosine";
import { MACHEP } from "./MACHEP";

/**
 * Prepare the Jacobian elliptic functions sn, cn, dn and amplitude phi at
 * parameter `m`.
 *
 * Port of Cephes `ellpj`. The arithmetic-geometric mean runs once here, and the
 * returned reader runs only the backward recurrence. Throws for `m` outside [0,
 * 1] or a mean that does not converge in nine terms.
 *
 * @reference [SciPy](https://github.com/scipy/scipy): the functions of its Cephes
 * sources
 */
export function prepareJacobi(
  m: number,
): (
  u: number,
) => AutoMovieGeometryEllipticFunctions.IJacobi {
  if (m < 0 || m > 1) throw new Error(`ellpj: m ${m} lies outside 0 to 1`);
  if (m < 1e-9) {
    const turned: Float64Array = new Float64Array(2);
    return (u: number): AutoMovieGeometryEllipticFunctions.IJacobi => {
      writeSineCosine(u, turned, 0);
      const t: number = turned[0]!;
      const b: number = turned[1]!;
      const ai: number = 0.25 * m * (u - t * b);
      return {
        sn: t - ai * b,
        cn: b + ai * t,
        dn: 1 - 0.5 * m * t * t,
        phi: u - ai,
      };
    };
  }
  if (m === 1) {
    return (u: number): AutoMovieGeometryEllipticFunctions.IJacobi => {
      // Divide both hyperbolic functions by exp(|u|) before taking ratios.
      const magnitude: number = Math.abs(u);
      const e: number = expBinary64(-magnitude);
      const square: number = e * e;
      const sech: number = (2 * e) / (1 + square);
      if (magnitude <= 0.5) {
        const sinh: number = sineOfHyperbola(u);
        return { sn: sinh * sech, cn: sech, dn: sech, phi: atanBinary64(sinh) };
      }
      const sign: number = u < 0 ? -1 : 1;
      return {
        sn: (sign * (1 - square)) / (1 + square),
        cn: sech,
        dn: sech,
        phi: sign * (Math.PI / 2 - 2 * atanBinary64(e)),
      };
    };
  }

  // The arithmetic-geometric mean's scale (DLMF 22.20(ii)).
  const a: number[] = [1];
  const c: number[] = [Math.sqrt(m)];
  let b: number = Math.sqrt(1 - m);
  let twon: number = 1;
  let i: number = 0;
  while (Math.abs(c[i]! / a[i]!) > MACHEP) {
    if (i >= 9) throw new Error(`ellpj: no convergence at m ${m}`);
    const ai: number = a[i]!;
    ++i;
    c[i] = (ai - b) / 2;
    const t: number = Math.sqrt(ai * b);
    a[i] = (ai + b) / 2;
    b = t;
    twon *= 2;
  }

  const terms: number = i;
  const scale: number = twon * a[terms]!;
  const turned: Float64Array = new Float64Array(2);

  // The backward recurrence.
  return (u: number): AutoMovieGeometryEllipticFunctions.IJacobi => {
    let term: number = terms;
    let phi: number = scale * u;
    let before: number = phi;
    do {
      const t: number = (c[term]! * sinBinary64(phi)) / a[term]!;
      before = phi;
      phi = (asinBinary64(t) + phi) / 2;
    } while (--term);
    writeSineCosine(phi, turned, 0);
    const sn: number = turned[0]!;
    const cn: number = turned[1]!;
    const dnfac: number = cosBinary64(phi - before);
    return {
      sn,
      cn,
      // See the discussion after DLMF 22.20.5.
      dn: Math.abs(dnfac) < 0.1 ? Math.sqrt(1 - m * sn * sn) : cn / dnfac,
      phi,
    };
  };
}

/**
 * The hyperbolic sine of `u` near zero.
 *
 * Near zero the two exponentials cancel, so its series is summed there. Its first
 * eight terms leave less than a rounding for `|u|` up to a half.
 */
function sineOfHyperbola(u: number): number {
  let term: number = u;
  let sum: number = u;
  for (let n: number = 2; n < 16; n += 2) {
    term *= (u * u) / (n * (n + 1));
    sum += term;
  }
  return sum;
}
