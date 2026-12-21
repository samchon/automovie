import { AutoMovieGeometryBinary64Operations } from "../../operations/AutoMovieGeometryBinary64Operations";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { SOLID_CHART_LARGEST_DIFFERENCE } from "./SOLID_CHART_LARGEST_DIFFERENCE";
import { SOLID_CHART_SMALLEST_DIFFERENCE } from "./SOLID_CHART_SMALLEST_DIFFERENCE";

const finiteBinary64Grid = AutoMovieGeometryBinary64Operations.finiteBinary64Grid;

export function incircleSolidChart(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
  c: Readonly<AutoMovieVector2Tuple>,
  d: Readonly<AutoMovieVector2Tuple>,
): number {
  const dx: number = d[0];
  const dy: number = d[1];
  const adx: number = a[0] - dx;
  const ady: number = a[1] - dy;
  const bdx: number = b[0] - dx;
  const bdy: number = b[1] - dy;
  const cdx: number = c[0] - dx;
  const cdy: number = c[1] - dy;
  const alift: number = adx * adx + ady * ady;
  const blift: number = bdx * bdx + bdy * bdy;
  const clift: number = cdx * cdx + cdy * cdy;
  const bdc: number = bdx * cdy;
  const cdb: number = cdx * bdy;
  const cda: number = cdx * ady;
  const adc: number = adx * cdy;
  const adb: number = adx * bdy;
  const bda: number = bdx * ady;
  const determinant: number =
    alift * (bdc - cdb) + blift * (cda - adc) + clift * (adb - bda);
  const permanent: number =
    (Math.abs(bdc) + Math.abs(cdb)) * alift +
    (Math.abs(cda) + Math.abs(adc)) * blift +
    (Math.abs(adb) + Math.abs(bda)) * clift;
  const bound: number = 16 * Number.EPSILON * permanent;

  // The filter's relative-error premise needs every product inside the normal
  // range: with each nonzero difference within 2^+-200, no product of four
  // leaves it, and a zero difference is exact. Other inputs take the exact path.
  if (
    Math.abs(determinant) > bound &&
    (adx === 0 || (Math.abs(adx) >= SOLID_CHART_SMALLEST_DIFFERENCE && Math.abs(adx) <= SOLID_CHART_LARGEST_DIFFERENCE)) &&
    (ady === 0 || (Math.abs(ady) >= SOLID_CHART_SMALLEST_DIFFERENCE && Math.abs(ady) <= SOLID_CHART_LARGEST_DIFFERENCE)) &&
    (bdx === 0 || (Math.abs(bdx) >= SOLID_CHART_SMALLEST_DIFFERENCE && Math.abs(bdx) <= SOLID_CHART_LARGEST_DIFFERENCE)) &&
    (bdy === 0 || (Math.abs(bdy) >= SOLID_CHART_SMALLEST_DIFFERENCE && Math.abs(bdy) <= SOLID_CHART_LARGEST_DIFFERENCE)) &&
    (cdx === 0 || (Math.abs(cdx) >= SOLID_CHART_SMALLEST_DIFFERENCE && Math.abs(cdx) <= SOLID_CHART_LARGEST_DIFFERENCE)) &&
    (cdy === 0 || (Math.abs(cdy) >= SOLID_CHART_SMALLEST_DIFFERENCE && Math.abs(cdy) <= SOLID_CHART_LARGEST_DIFFERENCE))
  )
    return determinant > 0 ? 1 : -1;
  const n: bigint[] = finiteBinary64Grid([a[0], a[1], b[0], b[1], c[0], c[1], dx, dy]);
  const x0: bigint = n[0]! - n[6]!;
  const y0: bigint = n[1]! - n[7]!;
  const x1: bigint = n[2]! - n[6]!;
  const y1: bigint = n[3]! - n[7]!;
  const x2: bigint = n[4]! - n[6]!;
  const y2: bigint = n[5]! - n[7]!;
  const exact: bigint =
    (x0 * x0 + y0 * y0) * (x1 * y2 - x2 * y1) +
    (x1 * x1 + y1 * y1) * (x2 * y0 - x0 * y2) +
    (x2 * x2 + y2 * y2) * (x0 * y1 - x1 * y0);
  return exact > 0n ? 1 : exact < 0n ? -1 : 0;
}
