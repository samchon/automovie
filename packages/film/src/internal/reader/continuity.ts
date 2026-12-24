import type {
  IAutoMovieProductionReader,
  IAutoMovieSequenceShot,
} from "@automovie/interface";

import type { IShotReader } from "./IShotReader";
import { stagedContinuity } from "./stagedContinuity";

/** Compare one channel across a hard cut. A text says why it does not continue. */
export function continuity(
  previous: IShotReader,
  current: IShotReader,
  before: number,
  after: number,
  requirement: IAutoMovieSequenceShot.IContinuity,
): Pick<IAutoMovieProductionReader.IContinuity, "compared" | "part" | "change"> | string {
  if (previous.binding.scene.id !== current.binding.scene.id ||
    previous.binding.scene.scope?.length !== current.binding.scene.scope?.length) return "The two plays show different scenes.";
  for (const [i, owner] of (previous.binding.scene.scope ?? []).entries()) {
    const next: typeof owner | undefined = current.binding.scene.scope?.[i];
    if (owner.type !== next?.type || owner.id !== next.id)
      return "The two plays show different scenes.";
  }
  return stagedContinuity(previous.staged, current.staged, before, after, requirement);
}
