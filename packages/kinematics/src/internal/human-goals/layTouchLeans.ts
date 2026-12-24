import type { ApplyGoals } from "../human-action/ApplyGoals";

/** Lean the bodies that touches pull before their limbs are fitted. */
export function layTouchLeans(
  leans: ReadonlyMap<string, ApplyGoals>,
  fitted: ReadonlyMap<string, ApplyGoals>,
): ReadonlyMap<string, ApplyGoals> {
  if (!leans.size) return fitted;
  const result = new Map(fitted);
  for (const [id, lean] of leans) {
    const solve: ApplyGoals | undefined = fitted.get(id);
    result.set(id, (instant, owner) => {
      const leaned = lean(instant, owner);
      return leaned.success && solve ? solve(instant, leaned.value) : leaned;
    });
  }
  return result;
}
