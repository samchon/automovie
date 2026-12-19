import type { IAutoMovieMotionHumanAgainst } from "@automovie/interface";

import type { IAgainst } from "./IAgainst";

/** An action for each answer a fact of another performer's action can give. */
export function byAgainst<Action>(
  when: IAutoMovieMotionHumanAgainst,
  act: (holds: boolean) => Action,
): IAgainst<Action> {
  return { when, then: act(true), otherwise: act(false) };
}
