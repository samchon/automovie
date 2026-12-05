import type { IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_PURSUIT_SEARCH } from "./HUMAN_PURSUIT_SEARCH";

/**
 * Search a set of places: walk to each in turn and stand there a while, as a
 * pursuer who has lost sight of the quarry goes from place to place and stops
 * to look. Each stop is anchored `<name><index>` from 0, so `sweeps` can time
 * the looks to them and another action can sync to one.
 *
 * Parameter chain: The searcher's chain so far.
 * Parameter places: The floor points visited, in order, world metres.
 * Parameter name: The stops' anchor prefix; `search` when absent.
 * Parameter pause: Seconds stood at each place; `SEARCH.pause` when absent.
 * Returns: The chain with a walk and a stand per place.
 */
export function humanPursuitSearch<
  Chain extends {
    walk(params: { to: IAutoMovieVector3 }): Chain;
    stand(params: { hold: number }, anchor?: string): Chain;
  },
>(
  chain: Chain,
  places: readonly IAutoMovieVector3[],
  name: string = "search",
  pause: number = HUMAN_PURSUIT_SEARCH.pause,
): Chain {
  let out: Chain = chain;
  places.forEach((to: IAutoMovieVector3, index: number): void => {
    out = out.walk({ to }).stand({ hold: pause }, `${name}${index}`);
  });
  return out;
}
