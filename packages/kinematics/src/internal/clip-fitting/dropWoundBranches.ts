import type { IClipBranch } from "./IClipBranch";
import { isPreferred } from "./isPreferred";

/**
 * Leave out branches that differ from a better one by full turns alone and can never catch up with it.
 *
 * Both have the same solutions ahead of them, and whatever one does, the other one can do beside it.
 * Its steps then have the same bits, because full turns are counted apart from the angles. Only a
 * limit parts them. The branch nearer to it can be lifted by it, with at most one more jump for each
 * turn between them, after which both are one. The branch farther from it is never lifted alone.
 *
 * This holds as long as no later second leaves a coordinate open, which the caller has to see to.
 *
 * @param branches All branches of one second whose solutions leave nothing open.
 * @param remaining Number of seconds from this one on. A coordinate steps by at most half a turn in each.
 * @returns The others in their order, or `branches` itself.
 */
export function dropWoundBranches(
  branches: readonly IClipBranch[],
  axes: readonly IClipBranch.IAxis[],
  remaining: number,
): readonly IClipBranch[] {
  if (branches.length < 2) return branches;
  const best: Record<string, IClipBranch> = {};
  const families: readonly string[] = branches.map((one) => {
    // Copies between two limits can be chosen freely, so only equal ones are compared.
    let family: string = String(one.solution);
    axes.forEach(({ winding }, axis) => {
      if (winding === "listed") family += `|${one.angles[axis]!}`;
    });
    const known: IClipBranch | undefined = best[family];
    if (!known || isPreferred(one, known)) best[family] = one;
    return family;
  });
  const left: readonly IClipBranch[] = branches.filter((one, index) => {
    const other: IClipBranch = best[families[index]!]!;
    return one === other || !cannotCatchUp(one, other, axes, remaining);
  });
  return left.length === branches.length ? branches : left;
}

function cannotCatchUp(
  one: IClipBranch,
  best: IClipBranch,
  axes: readonly IClipBranch.IAxis[],
  remaining: number,
): boolean {
  let isAlike: boolean = true;
  let lifts: number = 0;
  for (const [axis, { least, most, winding }] of axes.entries()) {
    if (winding !== "nearest") continue;
    const ahead: number = one.turns[axis]! - best.turns[axis]!;
    if (ahead === 0 || (least === -Infinity && most === Infinity)) continue;
    const isLower: boolean = least > -Infinity;
    const angles: readonly [number, number] = [one.angles[axis]!, best.angles[axis]!];
    const room: number = isLower ? Math.min(...angles) - least : most - Math.max(...angles);
    if (room >= 180 * remaining) continue;
    isAlike = false;
    if (isLower ? ahead > 0 : ahead < 0) lifts += Math.abs(ahead);
  }
  return isAlike || one.jumps > best.jumps + lifts;
}
