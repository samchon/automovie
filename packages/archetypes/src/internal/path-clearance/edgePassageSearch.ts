import { PASSAGE_SEARCH_REFINE } from "./PASSAGE_SEARCH_REFINE";

/**
 * The refused end of a bracket between an admitted second and a refused one, by
 * bisection.
 */
export function edgePassageSearch(
  below: (seconds: number) => boolean,
  admitted: number,
  refused: number,
): number {
  let outside: number = admitted;
  let within: number = refused;
  for (let step: number = 0; step < PASSAGE_SEARCH_REFINE; ++step) {
    const middle: number = (outside + within) / 2;
    if (below(middle)) within = middle;
    else outside = middle;
  }
  return within;
}
