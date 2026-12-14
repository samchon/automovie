import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export function prepareArcsCover(
  merged: readonly IAutoMovieSwivelArcs.IArc[] | "all",
): (low: number, high: number) => boolean {
  if (merged === "all") return (): boolean => true;
  return (low: number, high: number): boolean => {
    const turns: number = 360 * Math.floor(low / 360);
    let held: boolean = false;
    for (const arc of merged)
      held ||= arc.from <= low - turns && arc.to >= high - turns;
    return held;
  };
}
