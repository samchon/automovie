import type { IApproachPlan } from "./IApproachPlan";

/** Locations stay valid when fitting changes the timing of a meet without reordering it. */
export function indexArrivals(plans: readonly IApproachPlan[]) {
  const byTarget = new Map<number, { plan: number; place: number }[]>();
  for (const [plan, { meets }] of plans.entries())
    for (const [place, { target }] of meets.entries()) {
      let list = byTarget.get(target);
      if (!list) byTarget.set(target, list = []);
      if (list.at(-1)?.plan !== plan) list.push({ plan, place });
    }
  return (target: number) => byTarget.get(target) ?? [];
}
