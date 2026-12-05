import type { IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineConicArc } from "../../../geometry/AutoMovieEngineConicArc";
import { AutoMovieEngineConicHermite } from "../../../geometry/AutoMovieEngineConicHermite";

import { unread } from "./unread";
import type { Selection } from "./Selection";
import { selection } from "./types/selection";

/**
 * Read the radial value without phase derivatives.
 *
 * Throws for a failed curve, a phase without an admitted ray or a nonpositive
 * radius.
 */
export function value(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): number {
  const selected: Selection | null = selection(curve, phi);
  if (selected === null) throw unread(curve, phi);
  const { local, toEnd, arc, kind }: Selection = selected;
  if (local === 0) {
    if (arc.extents[0] <= 0)
      throw new Error(`View conic has no positive radius at phase ${phi}`);
    return arc.extents[0];
  }
  return kind === "conic"
    ? AutoMovieEngineConicArc.value(
        arc.extents[0],
        arc.extents[1],
        arc.shoulder,
        local,
      )
    : AutoMovieEngineConicHermite.value(
        kind === "start" ? arc.start! : arc.end!,
        kind === "start" ? local : toEnd,
      );
}
