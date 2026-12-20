import type { IGoalTrack } from "../human-goals/IGoalTrack";

export function mergeGrips(grips: readonly IGoalTrack[], goals: readonly IGoalTrack[]): IGoalTrack[] {
  const result: IGoalTrack[] = [];
  for (const grip of grips) {
    const path = grip.transport;
    let close = grip.end;
    if (path) for (const goal of goals)
      if (goal.held === path.prop && goal.performer === grip.performer && goal.limb === grip.limb &&
          goal.start >= path.stop && goal.start >= grip.start && goal.start < close)
        close = goal.start;
    if (close === grip.end) result.push(grip);
    else if (grip.start < close) result.push({ ...grip, end: close });
  }
  return result.concat(goals);
}
