import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";

/**
 * The releases of a way whose feet take turns: each foot leaves again with the step after next, and
 * the last two stay. An author whose foot steps twice in a row states the releases of that way.
 */
export function inTurn<Step extends { readonly side: AutoMovieBodySide }>(steps: readonly Step[]): inTurn.IReleased<Step> {
  const leaves = (index: number): string | null => (index < steps.length ? `off${index + 1}` : null);
  const [first, second] = [leaves(0), leaves(1)];
  return {
    steps: steps.map((step, index) => ({ ...step, until: leaves(index + 2) })),
    opening: steps[0]?.side === "left" ? { left: first, right: second } : { left: second, right: first },
  };
}
export namespace inTurn {
  export interface IReleased<Step> {
    readonly steps: readonly (Step & Pick<AutoMovieMotionWalk.IStep, "until">)[];
    readonly opening: AutoMovieMotionWalk.IOpening;
  }
}
