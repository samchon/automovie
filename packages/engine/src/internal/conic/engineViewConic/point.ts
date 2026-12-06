import type { IAutoMovieViewConic } from "@automovie/interface";
import { point as arcPoint } from "../engineConicArc/point";
import { point as hermitePoint } from "../engineConicHermite/point";

import type { Selection } from "./Selection";
import { selectPiece } from "./selectPiece";

/** Locate a phase's value in the selected quarter and source piece. */
export function point(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): Pick<IAutoMovieViewConic.IRay, "point" | "quarter"> | null {
  const selected: Selection | null = selectPiece(curve, phi);
  if (selected === null) return null;
  const { q, local, toEnd, arc, kind }: Selection = selected;
  const p: readonly [number, number] | null =
    kind === "conic"
      ? arcPoint(
          arc.extents[0],
          arc.extents[1],
          arc.shoulder,
          local,
        )
      : hermitePoint(
          kind === "start" ? arc.start! : arc.end!,
          kind === "start" ? local : toEnd,
        );
  return p === null
    ? null
    : { point: kind === "end" ? [p[1], p[0]] : p, quarter: q };
}
