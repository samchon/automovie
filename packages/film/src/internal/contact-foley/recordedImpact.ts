import type {
  IAutoMovieShotDisplay,
  IAutoMovieShotEventContract,
} from "@automovie/interface";

import type { IRecordedImpact } from "./IRecordedImpact";

/**
 * The shot's interaction event that records this contact's impact: one with a
 * velocity, inside the contract window, whose striker or struck body is a
 * subject, nearest the sampled second and first in shot order on a tie.
 */
export function recordedImpact(
  interactions: IAutoMovieShotDisplay["interactions"],
  event: IAutoMovieShotEventContract,
  shotSecond: number,
): IRecordedImpact | undefined {
  let best: IRecordedImpact | undefined;
  let nearest: number = Infinity;
  for (const row of interactions) {
    const { velocity, object, actor, target } = row.interaction;
    if (
      velocity === null ||
      row.shotSecond < event.window.from ||
      row.shotSecond > event.window.to
    )
      continue;
    const distance: number = Math.abs(row.shotSecond - shotSecond);
    if (distance >= nearest) continue;
    const striker: string | null = object ?? actor;
    if (
      !event.subjects.some(
        (subject: string): boolean =>
          subject === striker || subject === target,
      )
    )
      continue;
    best = { striker, velocity };
    if (distance === 0) break;
    nearest = distance;
  }
  return best;
}
