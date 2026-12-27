import type { ICubicEvidence } from "../least-work/ICubicEvidence";

/** Index checked pieces once, outside the loops over bodies and coordinates. */
export function prepareRanges(
  ranges: readonly ICubicEvidence[],
): ReadonlyMap<string, ICubicEvidence> {
  const known: Map<string, ICubicEvidence> = new Map();
  for (const row of ranges)
    known.set(`${row.body}/${row.coordinate}/${row.start}/${row.order}`, row);
  return known;
}
