import type { AutoMovieStagingUnit } from "@automovie/interface";

import type { ICubicEvidence } from "../least-work/ICubicEvidence";

/**
 * Read the unadjusted range of exactly one played piece.
 *
 * A key only selects a candidate. Compare before differentiation, including
 * the signs of zeros after restarting and adding the played coordinates.
 */
export function readCubicEvidence(
  ranges: ReadonlyMap<string, ICubicEvidence>,
  body: number,
  coordinate: number,
  order: 0 | 1 | 2,
  unit: AutoMovieStagingUnit,
  curve: Float64Array,
  start: number,
  seconds: number,
): ICubicEvidence["raw"] | undefined {
  if (!(seconds > 0) || curve.length !== 4) return undefined;
  const row: ICubicEvidence | undefined = ranges.get(
    `${body}/${coordinate}/${start}/${order}`,
  );
  if (
    row === undefined || row.body !== body || row.coordinate !== coordinate ||
    row.order !== order || row.unit !== unit || !Object.is(row.start, start) ||
    !Object.is(row.seconds, seconds) || row.coefficients.length !== 4
  ) return undefined;
  for (let i: number = 0; i < 4; ++i)
    if (!Object.is(row.coefficients[i], curve[i])) return undefined;
  return row.raw;
}
