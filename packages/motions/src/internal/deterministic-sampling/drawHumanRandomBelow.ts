import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";
import { drawHumanRandom } from "./drawHumanRandom";

/**
 * The engine's next word below a limit.
 */
export function drawHumanRandomBelow(
  state: IHumanRandomSeedsState,
  limit: number,
): IHumanRandomDrawn {
  let u: IHumanRandomDrawn = drawHumanRandom(state);
  while (u.value >= limit) u = drawHumanRandom(u.state);
  return u;
}
