import type { IGoalTrack } from "../human-goals/IGoalTrack";

export function mergeGrips(
  grips: readonly IGoalTrack[],
  goals: readonly IGoalTrack[],
): IGoalTrack[] {
  if (!goals.length || !grips.some((grip) => grip.transport))
    return [...grips, ...goals];
  const starts = new Map<string, Map<string, Map<IGoalTrack["limb"], number[]>>>();
  for (const goal of goals) {
    const prop = goal.held;
    if (prop === undefined) continue;
    let actors = starts.get(prop);
    if (!actors) starts.set(prop, actors = new Map());
    let limbs = actors.get(goal.performer);
    if (!limbs) actors.set(goal.performer, limbs = new Map());
    let times = limbs.get(goal.limb);
    if (!times) limbs.set(goal.limb, times = []);
    times.push(goal.start);
  }
  for (const actors of starts.values()) for (const limbs of actors.values())
    for (const times of limbs.values()) times.sort((a, b) => a - b);
  const result: IGoalTrack[] = [];
  for (const grip of grips) {
    const path = grip.transport;
    let close = grip.end;
    const times = path &&
      starts.get(path.prop)?.get(grip.performer)?.get(grip.limb);
    if (path && times) {
      // Only a passive tail yields. Keep explicit overlaps for conflict admission.
      const earliest = Math.max(path.stop, grip.start);
      let low = 0, high = times.length;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (times[mid]! < earliest) low = mid + 1;
        else high = mid;
      }
      if (low < times.length && times[low]! < close) close = times[low]!;
    }
    if (close === grip.end) result.push(grip);
    else if (grip.start < close) result.push({ ...grip, end: close });
  }
  return result.concat(goals);
}
