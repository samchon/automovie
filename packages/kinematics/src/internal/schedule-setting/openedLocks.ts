import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { ILeg } from "../leg-solving/ILeg";
import { addressKey } from "../staging-opening/addressKey";

/**
 * Tell in which seconds each lock with a condition holds, as far as the legs have decided it.
 *
 * One that holds when the leg begins holds on until a later leg ends it.
 *
 * @returns The seconds by the number of the lock, as `holdLocks` takes them.
 */
export function openedLocks(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  locks: ILeg["locks"],
): ReadonlyMap<number, readonly IAutoMovieMotionInterval[]> {
  const opened: Map<number, readonly IAutoMovieMotionInterval[]> = new Map();
  for (const [number, { statement, address }] of statements.entries()) {
    if (statement.type !== "lock" || statement.while === undefined) continue;
    const lock: string = addressKey(address);
    const own: ILeg["locks"] = locks.filter((one) => one.lock === lock);
    const times: readonly IAutoMovieMotionInterval[] = own.flatMap(
      ({ second, holds }, index) => {
        const end: number = own[index + 1]?.second ?? Infinity;
        return holds && second < end ? [{ start: second, end }] : [];
      },
    );
    if (times.length > 0) opened.set(number, times);
  }
  return opened;
}
