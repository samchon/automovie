import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";

export function prepareNearestOutsideArcs(
  merged: readonly IAutoMovieSwivelArcs.IArc[] | "all",
): (swivel: number) => number | null {
  if (merged === "all") return (): null => null;
  return (swivel: number): number => {
    const at: number = positiveModulo(swivel, 360);
    let outside: number | null = null;
    for (const arc of merged)
      if (outside === null && arc.from <= at && at <= arc.to)
        outside = at - arc.from <= arc.to - at ? arc.from : arc.to;
    return outside ?? swivel;
  };
}
