/**
 * Project the free column of a differential with an immovable edge.
 *
 * Write the differential in a basis along the edge and its perpendicular.
 * The free column lies in an ellipsoid with one semiaxis along the fixed
 * column and a circular cross section. At saturation only a disk remains.
 * Normalize the KKT secular equation by `b = maximum^2` to avoid quartic
 * underflow/overflow, solve axial, radial and isotropic cases in closed form,
 * and solve the remaining strictly convex monotone rational equation by
 * safeguarded Newton-Raphson from a tight analytical bracket.
 * See Eberly, Distance from a Point to an Ellipse, an Ellipsoid, or a
 * Hyperellipsoid, section 4.
 * https://www.geometrictools.com/Documentation/DistancePointEllipseEllipsoid.pdf#page=21
 */
export function prepareSkinFixedEdge(
  maximum: number,
  x: number,
  y: number,
  z: number,
): (residual: Float64Array, u: number, v: number, w: number) => number {
  const square: number = x * x + y * y + z * z;
  const inverse: number = square ? 1 / square : 0;
  const b: number = maximum * maximum;
  const a: number = Math.max(0, b - square);
  const alpha: number = b > 0 ? a / b : 0;

  return (residual: Float64Array, u: number, v: number, w: number): number => {
    const share: number = (u * x + v * y + w * z) * inverse;
    const px: number = share * x;
    const py: number = share * y;
    const pz: number = share * z;
    const qx: number = u - px;
    const qy: number = v - py;
    const qz: number = w - pz;
    const perpendicular: number = qx * qx + qy * qy + qz * qz;
    let axial: number;
    let radial: number;
    if (a === 0) {
      axial = 1;
      radial = perpendicular <= b ? 0 : 1 - maximum / Math.sqrt(perpendicular);
    } else {
      const parallel: number = px * px + py * py + pz * pz;
      const p: number = parallel / b;
      const q: number = perpendicular / b;
      if (p / alpha + q <= 1) return 0;
      if (p === 0) {
        axial = 0;
        radial = 1 - 1 / Math.sqrt(q);
      } else if (q === 0) {
        axial = 1 - Math.sqrt(alpha / p);
        radial = 0;
      } else if (alpha === 1) {
        const factor: number = 1 - 1 / Math.sqrt(p + q);
        axial = factor;
        radial = factor;
      } else {
        const ap: number = alpha * p;
        let lo: number = Math.max(0, Math.sqrt(ap) - alpha, Math.sqrt(q) - 1);
        let hi: number = Math.sqrt(ap + q) - alpha;
        if (hi < lo) hi = lo;
        const daHi: number = alpha + hi;
        const dbHi: number = 1 + hi;
        if (ap / (daHi * daHi) + q / (dbHi * dbHi) > 1)
          hi = Math.sqrt(ap + q);
        let mu: number = lo;
        for (let step: number = 0; step < MAX_NEWTON_STEPS; ++step) {
          const da: number = alpha + mu;
          const db: number = 1 + mu;
          const ta: number = ap / (da * da);
          const tb: number = q / (db * db);
          const g: number = ta + tb - 1;
          if (g === 0) {
            hi = mu;
            break;
          }
          if (g > 0) lo = mu;
          else hi = mu;
          // At hi the projected column has length at most maximum. Each
          // component on the principal axes changes by at most its length
          // times (hi - lo) / (alpha + lo). Use the stretch solver's
          // roundoff allowance and always keep the feasible endpoint.
          const width: number = 64 * Number.EPSILON * (alpha + lo);
          if (hi - lo <= width) break;
          const delta: number = g / (2 * (ta / da + tb / db));
          const next: number = mu + delta;
          if (g > 0 && delta <= width) {
            // Convexity puts the Newton step below the root. Try twice
            // that step with room for rounding, within the same budget.
            const bound: number = lo + Math.min(
              width,
              2 * delta + 2 * Number.EPSILON * (alpha + lo),
            );
            const along: number = alpha + bound;
            const across: number = 1 + bound;
            if (ap / (along * along) + q / (across * across) <= 1) {
              hi = bound;
              break;
            }
          }
          mu = next > lo && next < hi ? next : lo + (hi - lo) * 0.5;
          if (mu <= lo || mu >= hi) break;
        }
        axial = hi / (alpha + hi);
        radial = hi / (1 + hi);
      }
    }
    const dx: number = axial * px + radial * qx;
    const dy: number = axial * py + radial * qy;
    const dz: number = axial * pz + radial * qz;
    residual[0] = dx;
    residual[1] = dy;
    residual[2] = dz;
    return dx * dx + dy * dy + dz * dz;
  };
}

/** Upper bound on safeguarded Newton/bisection steps, enough for full binary64 bisection if needed. */
const MAX_NEWTON_STEPS: number = 64;
