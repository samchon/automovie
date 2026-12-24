import type { ISkinPoseKey } from "./ISkinPoseKey";

/** A pose between two keys at which their blend is compared with the solved surface. */
interface IProbe {
  readonly pose: number;
  readonly from: ISkinPoseKey;
  readonly to: ISkinPoseKey;

  /** The share of the way from one key to the other. */
  readonly share: number;
}

/**
 * Find the middle of the step in which the skins of an interval press each other most.
 *
 * The choice of keys infers what happens inside a step from the poses at its ends.
 * Where two skins are deepest in each other that is least sure, so one more pose is
 * solved there. An interval whose skins never press each other has nothing to compare.
 */
export function probeDeepest(keys: readonly ISkinPoseKey[]): IProbe | null {
  let deepest: ISkinPoseKey | undefined;
  let most: number = 0;
  for (const key of keys)
    for (const shift of key.value.shifts)
      if (Math.abs(shift) > most) {
        most = Math.abs(shift);
        deepest = key;
      }
  if (!deepest) return null;
  // The last pose of an interval has no step after it.
  const pose: number =
    Math.min(Math.floor(deepest.pose), Math.ceil(keys.at(-1)!.pose) - 1) + 0.5;
  const next: number = keys.findIndex((key) => key.pose > pose);
  if (next <= 0) return null;
  const [from, to]: readonly [ISkinPoseKey, ISkinPoseKey] = [keys[next - 1]!, keys[next]!];
  return { pose, from, to, share: (pose - from.pose) / (to.pose - from.pose) };
}
