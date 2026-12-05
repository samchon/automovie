import type { IAutoMovieComposition } from "@automovie/interface";

import { refuse } from "./refuse";

/**
 * Count walk-order leaves and admit ordinary sequence and parallel groups in
 * the replacement.
 */
export function count(node: IAutoMovieComposition, replacement: boolean): number {
  switch (node.type) {
    case "intent":
      if (replacement && node.intent.until !== undefined)
        refuse("the replacement cannot cut an action");
      return 1;
    case "sequence":
    case "parallel":
      return node.parts.reduce(
        (sum: number, part: IAutoMovieComposition): number =>
          sum + count(part, replacement),
        0,
      );
    case "at":
      if (replacement)
        refuse("the replacement cannot use anchor-relative placement");
      return count(node.part, replacement);
  }
  return refuse("the composition contains an unknown node kind");
}
