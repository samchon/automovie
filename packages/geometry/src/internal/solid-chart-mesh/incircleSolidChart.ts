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
  const values: number[] = [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]];
  const adx: number = a[0] - d[0];
  const ady: number = a[1] - d[1];
  const bdx: number = b[0] - d[0];
  const bdy: number = b[1] - d[1];
  const cdx: number = c[0] - d[0];
  const cdy: number = c[1] - d[1];
  const alift: number = adx * adx + ady * ady;
  const blift: number = bdx * bdx + bdy * bdy;
  const clift: number = cdx * cdx + cdy * cdy;
  const bc: number = bdx * cdy - cdx * bdy;
  const ca: number = cdx * ady - adx * cdy;
  const ab: number = adx * bdy - bdx * ady;
  const determinant: number = alift * bc + blift * ca + clift * ab;
  const permanent: number =
    (Math.abs(bdx * cdy) + Math.abs(cdx * bdy)) * alift +
    (Math.abs(cdx * ady) + Math.abs(adx * cdy)) * blift +
    (Math.abs(adx * bdy) + Math.abs(bdx * ady)) * clift;
  const bound: number = 16 * Number.EPSILON * permanent;

  // The filter's relative-error premise needs every product inside the normal
  // range: with each nonzero difference within 2^+-200, no product of four
  // leaves it, and a zero difference is exact. Other inputs take the exact path.
  if (
    [adx, ady, bdx, bdy, cdx, cdy].every(
      (value: number): boolean =>
        value === 0 ||
        (Math.abs(value) >= SOLID_CHART_SMALLEST_DIFFERENCE && Math.abs(value) <= SOLID_CHART_LARGEST_DIFFERENCE),
    ) &&
    Math.abs(determinant) > bound
  )
    return determinant > 0 ? 1 : -1;
  const n: bigint[] = finiteBinary64Grid(values);
  const x: bigint[] = [n[0]! - n[6]!, n[2]! - n[6]!, n[4]! - n[6]!];
  const y: bigint[] = [n[1]! - n[7]!, n[3]! - n[7]!, n[5]! - n[7]!];
  const lift: bigint[] = [0, 1, 2].map(
    (k: number): bigint => x[k]! * x[k]! + y[k]! * y[k]!,
  );
  const exact: bigint =
    lift[0]! * (x[1]! * y[2]! - x[2]! * y[1]!) +
    lift[1]! * (x[2]! * y[0]! - x[0]! * y[2]!) +
    lift[2]! * (x[0]! * y[1]! - x[1]! * y[0]!);
  return exact > 0n ? 1 : exact < 0n ? -1 : 0;
}
