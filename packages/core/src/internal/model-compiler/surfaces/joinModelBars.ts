import type { IAutoMovieVector3 } from "@automovie/interface";

import { vectorClose } from "../../shot-contract/vectorClose";

/** A bar from one point to another, metres. */
export type ModelSegment = readonly [IAutoMovieVector3, IAutoMovieVector3];

/**
 * The joints of bars that meet end to end, in order, whichever way each bar
 * runs.
 *
 * Neighbouring bars share a place, as two edges of the skeleton in Blender's
 * skin modifier share a vertex (`MOD_skin.cc`, `find_chain_start_vert`).
 *
 * @returns One point more than the bars.
 * @throws {Error} If two neighbours share no end.
 */
export function joinModelBars(
  bars: readonly ModelSegment[],
): IAutoMovieVector3[] {
  const [first, second]: readonly (ModelSegment | undefined)[] = bars;
  if (first === undefined) throw new Error("a chain needs at least one bar");
  const forward: boolean =
    second === undefined ||
    second.some((end: IAutoMovieVector3): boolean =>
      vectorClose(end, first[1]),
    );
  const nodes: IAutoMovieVector3[] = forward
    ? [first[0], first[1]]
    : [first[1], first[0]];
  for (let k: number = 1; k < bars.length; ++k) {
    const last: IAutoMovieVector3 = nodes[k]!;
    const [from, to]: ModelSegment = bars[k]!;
    if (vectorClose(from, last)) nodes.push(to);
    else if (vectorClose(to, last)) nodes.push(from);
    else throw new Error(`bar ${k + 1} of a chain does not meet bar ${k}`);
  }
  return nodes;
}
