/**
 * Normalize finite derivative coefficients before solving, retaining tiny
 * nonzero curves; select roots strictly inside (0,1), with stable paired roots
 * avoiding subtraction cancellation.
 */
export function interiorQuadraticRoots(
  a: number,
  b: number,
  c: number,
): number[] {
  const scale: number = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
  if (scale === 0) return [];
  const qa: number = a / scale;
  const qb: number = b / scale;
  const qc: number = c / scale;
  const roots: number[] =
    qa === 0
      ? qb === 0
        ? []
        : [-qc / qb]
      : ((): number[] => {
          const discriminant: number = qb * qb - 4 * qa * qc;
          if (discriminant < 0) return [];
          const root: number = Math.sqrt(discriminant);
          if (root === 0) return [-qb / (2 * qa)];
          const paired: number = -0.5 * (qb + (qb >= 0 ? root : -root));
          return [paired / qa, qc / paired];
        })();
  return roots.filter((root: number): boolean => root > 0 && root < 1);
}
