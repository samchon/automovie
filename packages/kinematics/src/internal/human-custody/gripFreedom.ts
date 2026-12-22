import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IGripWindow } from "./IGripWindow";

/**
 * What a hand may still choose of the way it holds a prop, for the whole body to
 * settle once over the whole hold.
 *
 * @param share How much of the choice an instant shows: all of it while the hand
 *   holds, and less on the way there and back.
 */
export function gripFreedom(
  performer: string,
  prop: string,
  { side, start, since = start, free }: Pick<IGripWindow, "side" | "start" | "since" | "free">,
  share: number,
): IBodyFreedom[] {
  return free?.length && share > 0 ? [{ id: `grip/${performer}/${side}/${prop}/${since}`, share, motions: free }] : [];
}
