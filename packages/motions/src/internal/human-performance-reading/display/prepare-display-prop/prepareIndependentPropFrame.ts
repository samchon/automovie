import type { Prop } from "../../Prop";

export function prepareIndependentPropFrame({ prop, tethered, grips, driven }: Prop): (
  time: number,
) => boolean {
  if (tethered.length !== 0) return (): boolean => false;
  if (prop.motion !== undefined || (grips?.length ?? 0) === 0)
    return (): boolean => true;
  // During a root path the producer reads the drive before consulting custody.
  return (time): boolean => time < (driven?.at(time)?.end ?? -Infinity);
}
