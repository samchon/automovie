import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";

/**
 * Keep back what a piece of work tells until it is known whether that work is played.
 *
 * A round that is done again would else leave findings about a movement that nobody sees.
 */
export function holdFindings(timed: ITimed): IHeld {
  const told: Parameters<IPasses["tell"]>[] = [];
  return {
    timed: {
      ...timed,
      passes: { ...timed.passes, tell: (...one) => told.push(one) },
    },
    release: () => told.splice(0).forEach((one) => timed.passes.tell(...one)),
  };
}

/** A staging whose findings wait. */
interface IHeld {
  /** The same staging. What is told through it is kept back. */
  readonly timed: ITimed;

  /** Tell what was kept back, because the work that it speaks of is the one that is played. */
  readonly release: () => void;
}
