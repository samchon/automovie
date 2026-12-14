import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export function prepareHoldingArc(
  arcs: readonly IAutoMovieSwivelArcs.IArc[],
): (swivel: number) => IAutoMovieSwivelArcs.IArc | null {
  return (swivel: number): IAutoMovieSwivelArcs.IArc | null => {
    let held: IAutoMovieSwivelArcs.IArc | null = null;
    for (const arc of arcs) {
      const shift: number = 360 * Math.floor((swivel - arc.from) / 360);
      if (held === null && swivel - shift <= arc.to)
        held = { from: arc.from + shift, to: arc.to + shift };
    }
    return held;
  };
}
