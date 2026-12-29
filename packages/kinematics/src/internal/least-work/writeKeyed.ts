import type { IKeyedCurves } from "./IKeyedCurves";
import { knotCurve } from "./knotCurve";

/**
 * Write each named track beside the same track of the previous edition.
 * Equal names are only candidates. Each reused piece must match both complete knots.
 */
export function writeKeyed(before: readonly IKeyedCurves.IWay[]) {
  const earlier = before.length ? new Map<string, { ways: IKeyedCurves.IWay[]; next: number }>() : null;
  for (const one of before) {
    const rows = earlier!.get(one.name);
    if (rows) rows.ways.push(one);
    else earlier!.set(one.name, { ways: [one], next: 0 });
  }
  const result: IKeyedCurves.IWay[] = [];
  const write: IKeyedCurves = (name, kind, knots, fit) => {
    const rows = earlier?.get(name);
    const report: { unsupported?: true } = {};
    const curve = knotCurve(kind, knots, rows?.ways[rows.next++], fit && {
      tolerance: fit.tolerance,
      unsupported: (start, end) => {
        report.unsupported = true;
        fit.unsupported(start, end);
      },
    });
    result.push({ name, curve, knots, ...(fit && { tolerance: fit.tolerance }), ...report });
    return curve;
  };
  return { write, finish: (): readonly IKeyedCurves.IWay[] => result };
}
