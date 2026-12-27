import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** 3-point Gauss-Legendre abscissa `sqrt(3/5)`. */
const GL3_NODE: number = Math.sqrt(3 / 5);

/** Outer weight `5/9` of 3-point Gauss-Legendre on `[-1, 1]`. */
const GL3_OUTER: number = 5 / 9;

/** Center weight `8/9` of 3-point Gauss-Legendre on `[-1, 1]`. */
const GL3_CENTER: number = 8 / 9;

/**
 * Estimate the 3D arc length of a cubic curve `(px(u), py(u), pz(u))` over `[from, to]`
 * using 3-point Gauss-Legendre quadrature (exact for polynomial speed integrands up to
 * degree 5).
 */
export function cubicArcLength3(
  cx: ArrayLike<number>,
  ox: number,
  cy: ArrayLike<number>,
  oy: number,
  cz: ArrayLike<number>,
  oz: number,
  from: number,
  to: number,
): number {
  const half: number = 0.5 * (to - from);
  if (half === 0) return 0;
  const mid: number = 0.5 * (from + to);
  const shift: number = half * GL3_NODE;

  const x1: number = cx[ox + 1]!;
  const x2: number = 2 * cx[ox + 2]!;
  const x3: number = 3 * cx[ox + 3]!;
  const y1: number = cy[oy + 1]!;
  const y2: number = 2 * cy[oy + 2]!;
  const y3: number = 3 * cy[oy + 3]!;
  const z1: number = cz[oz + 1]!;
  const z2: number = 2 * cz[oz + 2]!;
  const z3: number = 3 * cz[oz + 3]!;

  const speed = (u: number): number => {
    const dx: number = x1 + u * (x2 + u * x3);
    const dy: number = y1 + u * (y2 + u * y3);
    const dz: number = z1 + u * (z2 + u * z3);
    const d2: number = dx * dx + dy * dy + dz * dz;
    return d2 > 1e-200 && d2 < 1e200
      ? Math.sqrt(d2)
      : hypotBinary64(dx, dy, dz);
  };

  return (
    Math.abs(half) *
    (GL3_OUTER * speed(mid - shift) +
      GL3_CENTER * speed(mid) +
      GL3_OUTER * speed(mid + shift))
  );
}
