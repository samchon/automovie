import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";

export function unionArcs(
  arcs: readonly IAutoMovieSwivelArcs.IArc[],
): IAutoMovieSwivelArcs.IArc[] | "all" {
  const pieces: IAutoMovieSwivelArcs.IArc[] = [];
  for (const arc of arcs) {
    const from: number = positiveModulo(arc.from, 360);
    // An arc that starts in the turn keeps its end. Rebuilding the end from the
    // width can move it by a rounding, which opens or closes a gap to the next.
    const to: number = from === arc.from ? arc.to : from + (arc.to - arc.from);
    for (const turn of [-360, 0, 360])
      pieces.push({ from: from + turn, to: to + turn });
  }
  pieces.sort(
    (x: IAutoMovieSwivelArcs.IArc, y: IAutoMovieSwivelArcs.IArc): number =>
      x.from - y.from,
  );
  const out: IAutoMovieSwivelArcs.IArc[] = [];
  for (const piece of pieces) {
    const last: IAutoMovieSwivelArcs.IArc | undefined = out[out.length - 1];
    if (last !== undefined && piece.from <= last.to)
      last.to = Math.max(last.to, piece.to);
    else out.push({ ...piece });
  }
  if (
    out.some(
      (arc: IAutoMovieSwivelArcs.IArc): boolean =>
        arc.from <= 0 && arc.to >= 360,
    )
  )
    return "all";
  return out;
}
