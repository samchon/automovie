/**
 * Find reusable placements on a single evaluator's grid. Compare both arms
 * after interpolation, since an unchanged knot can have different neighbours
 * when only rates move. A signed zero can change the pose chart's branch.
 *
 * @returns A change flag per waypoint, or undefined to read the entire path.
 */
export function readHumanArmTrajectoryChanges(
  previous: readonly (readonly (readonly number[])[])[],
  current: readonly (readonly (readonly number[])[])[],
): boolean[] | undefined {
  const count: number = current[0]?.length ?? 0;
  if (previous.length !== current.length) return undefined;
  for (let a: number = 0; a < current.length; ++a)
    if (previous[a]!.length !== count || current[a]!.length !== count)
      return undefined;
  let changed: boolean[] | undefined;
  station: for (let k: number = 0; k < count; ++k) {
    for (let a: number = 0; a < current.length; ++a) {
      const before: readonly number[] = previous[a]![k]!;
      const after: readonly number[] = current[a]![k]!;
      if (before.length !== after.length) continue station;
      for (let d: number = 0; d < after.length; ++d)
        if (!Object.is(before[d], after[d])) continue station;
    }
    changed ??= new Array<boolean>(count).fill(true);
    changed[k] = false;
  }
  return changed;
}
