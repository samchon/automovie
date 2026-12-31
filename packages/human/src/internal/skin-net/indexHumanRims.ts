import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import type { IHumanRimAddress } from "./IHumanRimAddress";
import { resolveHumanRim } from "./resolveHumanRim";

/** Index physical samples once, before assigning any duplicated texture rows. */
export function indexHumanRims(
  net: IHumanSurfaceNet,
  count: number,
): Map<number, IHumanRimAddress[]> {
  const result = new Map<number, IHumanRimAddress[]>();
  for (const [name, [upper, lower]] of Object.entries(net.rims)) {
    const rim = resolveHumanRim(net, name, count);
    if (!rim) throw new RangeError(`Ambiguous material path at ${name}.`);
    const extra = new Map(rim.splits.map(([v, , , t]) => [v, t]));
    for (const wall of ["upper", "lower"] as const) {
      const own = wall === "upper" ? upper : lower;
      const other = wall === "upper" ? lower : upper;
      let k = 0;
      for (const v of rim[wall]) {
        if (v === own[k + 1] && k + 2 < own.length) ++k;
        const item: IHumanRimAddress = {
          name, wall,
          edge: [own[k]!, own[k + 1]!],
          opposite: [other[k]!, other[k + 1]!],
          fraction: extra.get(v) ?? (v === own[k] ? 0 : 1),
        };
        const prior = result.get(v);
        if (prior) prior.push(item);
        else result.set(v, [item]);
      }
    }
  }
  return result;
}
