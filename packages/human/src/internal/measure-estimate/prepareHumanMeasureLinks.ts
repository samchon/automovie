import type { HumanMeasureName } from "./HumanMeasureName";

/** Share the links with stature only within one conditioning of one population. */
export function prepareHumanMeasureLinks(
  table: Readonly<Record<HumanMeasureName, readonly number[]>>,
) {
  let links: Map<HumanMeasureName, number> | undefined;
  return {
    table,
    correlation(name: HumanMeasureName): number {
      const found = links?.get(name);
      if (found !== undefined) return found;
      const row = table[name];
      const stature = table.stature;
      let sum = 0;
      for (let i = 2; i < row.length; ++i) sum += row[i]! * stature[i]!;
      links ??= new Map();
      links.set(name, sum);
      return sum;
    },
  };
}
