import type { IAutoMovieMotionOccurrence } from "@automovie/interface";

import type { IMotionScope } from "./IMotionScope";

/** Project one active stack into an occurrence without retaining its environment. */
export function motionOccurrence(
  scope: IMotionScope,
  slot: number,
): IAutoMovieMotionOccurrence {
  const path: number[] = [slot];
  const iterations: number[] = [];
  for (
    let node: IMotionScope | undefined = scope;
    node !== undefined;
    node = node.parent
  ) {
    if (node.iteration !== undefined) iterations.push(node.iteration);
    if (node.branch !== undefined) path.push(node.branch);
    if (node.slot !== undefined) path.push(node.slot);
  }
  return {
    root: scope.root,
    path: path.reverse(),
    iterations: iterations.reverse(),
  };
}
