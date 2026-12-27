import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { squareOf } from "../scalar-arithmetic/squareOf";

/**
 * Project the free column of a differential with an immovable edge.
 *
 * Write the differential in a basis along the edge and its perpendicular.
 * The free column lies in an ellipsoid with one semiaxis along the fixed
 * column and a circular cross section. At saturation only a disk remains.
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

  // Every projection writes both coefficients before its search reads them,
  // so one predicate serves all of them without an allocation.
  let ap: number = 0;
  let bq: number = 0;
  function outside(lambda: number): boolean {
    return ap / squareOf(a + lambda) + bq / squareOf(b + lambda) > 1;
  }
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
      if (parallel / a + perpendicular / b <= 1) return 0;
      ap = a * parallel;
      bq = b * perpendicular;
      const lambda: number = bracketedBisection(
        outside,
        0,
        Math.sqrt(ap + bq),
        Number.MIN_VALUE,
      );
      axial = lambda / (a + lambda);
      radial = lambda / (b + lambda);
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
