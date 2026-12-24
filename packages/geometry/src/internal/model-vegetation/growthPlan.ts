import type { IGrowthRule } from "./IGrowthRule";
import { growthFaults } from "./growthFaults";
import { growthRounds } from "./growthRounds";
import { holdGrowthSize } from "./holdGrowthSize";

/**
 * Admit a growth and hold its size against the memory of one mesh before the first limb
 * grows, where every section is drawn with this many vertices and indices or more.
 */
export function growthPlan(
  rule: IGrowthRule,
  { vertices, indices }: { readonly vertices: number; readonly indices: number },
): void {
  const faults: readonly growthFaults.IFault[] = growthFaults(rule);
  if (faults.length)
    throw new RangeError(faults.map(({ path, reason }): string => `rule${path}: ${reason}`).join(" / "));
  const most: number = rule.most ?? 0xffffffff;
  let sections: number = 0;
  for (const kind of growthRounds(rule)) {
    sections += kind.count * kind.sections;
    // Growing stops at the most, and no mesh holds more sections than the default.
    if (sections >= most) break;
  }
  sections = Math.min(sections, most);
  holdGrowthSize(sections * vertices, sections * indices);
}
