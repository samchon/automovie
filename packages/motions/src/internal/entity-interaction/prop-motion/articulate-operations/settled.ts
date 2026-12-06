import type { IPlanned } from "./IPlanned";

/**
 * The second a profile's value has settled for the rig's check: its end, or
 * for a closer that never settles the second `e^-64` of its way is left, and
 * for a pendulum one whole period, after which it repeats.
 */
export function settled(entry: IPlanned): number {
  const { profile, plan }: IPlanned = entry;
  if (profile.type === "pendulum") return plan.start + entry.period!;
  if (profile.type === "damped")
    return plan.start + 64 / (2 * Math.PI * profile.frequency);
  return plan.end;
}
