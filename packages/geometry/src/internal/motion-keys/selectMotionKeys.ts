import type { IMotionKey } from "./IMotionKey";
import { chooseMotionKeys } from "./chooseMotionKeys";

/**
 * Replace a motion's solved values by keys whose straight lines stay near them.
 *
 * It solves one value at a time and only the ones that `chooseMotionKeys` asks
 * for.
 *
 * @param poses One list of numbers per pose, all of one length, in even steps.
 * @param solve The value at a pose, or at a fraction of the way to the next.
 * @param miss How far a value lies from the line between two others.
 * @param tolerance The largest miss that needs no key.
 * @param signals One list of numbers per pose, all of one length, that rise or dip
 * where the value may leave its line, and stay exactly equal where nothing happens.
 * @param bound The most that the value can miss the line between its own values at
 * two poses anywhere between them, Infinity where nothing useful is proved.
 * @returns The poses that hold keys, increasing, their values, and whether the
 * bound proves the line to each.
 */
export function selectMotionKeys<T>(
  poses: readonly Float64Array[],
  solve: (pose: number) => T,
  miss: (from: T, to: T, share: number, solved: T) => number,
  tolerance: number,
  signals?: readonly Float64Array[],
  bound?: (from: number, to: number) => number,
): IMotionKey<T>[] {
  const keys: IMotionKey<T>[] = [];
  const choice: ReturnType<typeof chooseMotionKeys<T>> = chooseMotionKeys(
    poses,
    miss,
    tolerance,
    (key: IMotionKey<T>): void => void keys.push(key),
    signals,
    bound,
  );
  let step: ReturnType<typeof choice.next> = choice.next();
  while (step.done !== true) step = choice.next(solve(step.value.pose));
  return keys;
}
