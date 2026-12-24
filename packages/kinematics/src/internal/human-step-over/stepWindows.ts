import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IStepClock } from "./IStepClock";

// Read the placed instants, including silent ones, before restricting the
// performed prefix. A cut never rescales either foot's swing.
export function stepWindows(clock: IStepClock, row: Reader.IAction) {
  const times: Map<string, number> = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const a: number | undefined = times.get(clock.times.leadToeOff);
  const b: number | undefined = times.get(clock.times.leadContact);
  const c: number | undefined = times.get(clock.times.trailToeOff);
  const d: number | undefined = times.get(clock.times.trailContact);
  if (a === undefined || b === undefined || c === undefined || d === undefined ||
      !(row.entry <= a &&
        a < b &&
        b <= c &&
        c < d &&
        d <= Number.MAX_VALUE)) return null;
  const trail: AutoMovieHumanSide = clock.lead === "left" ? "right" : "left";
  return {
    lead: { side: clock.lead, leave: a, touch: b },
    trail: { side: trail, leave: c, touch: d },
  };
}
