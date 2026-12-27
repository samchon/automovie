import type { IKeyedCurves } from "./IKeyedCurves";
import { knotCurve } from "./knotCurve";

/**
 * Write each named track beside the same track of the previous edition.
 * Equal names are only candidates. Each reused piece must match both complete knots.
 */
export function writeKeyed(before: readonly IKeyedCurves.IWay[]) {
  const earlier = new Map<string, IKeyedCurves.IWay[]>();
  for (const one of before) {
    const rows = earlier.get(one.name);
    if (rows) rows.push(one);
    else earlier.set(one.name, [one]);
  }
  const visits = new Map<string, number>();
  const result: IKeyedCurves.IWay[] = [];
  const write: IKeyedCurves = (name, kind, knots) => {
    const index = visits.get(name) ?? 0;
    visits.set(name, index + 1);
    const curve = knotCurve(kind, knots, earlier.get(name)?.[index]);
    result.push({ name, curve, knots });
    return curve;
  };
  return { write, finish: (): readonly IKeyedCurves.IWay[] => result };
}
