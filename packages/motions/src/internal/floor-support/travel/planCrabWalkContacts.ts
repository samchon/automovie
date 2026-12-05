import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import type { ICrabWalkClock } from "./ICrabWalkClock";

/**
 * One end of the crawl as the clock reads it.
 */
interface IEnd {
  /**
   * The contact part at the end.
   */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /**
   * Its phase in the stride cycle: 0 for the right hand and the left foot,
   * one half for the other pair, the diagonal sequence of a quadrupedal walk
   * (Hildebrand 1965).
   */
  phase: number;
}

/**
 * Each end's plant windows: it bears from the settle to its first swing,
 * between its swings, and from its last landing to the end.
 * Parameter clock: The crawl's clock.
 * Parameter ends: The ends.
 * Returns: The windows, as shares of the plan.
 */
export function planCrabWalkContacts(
  clock: ICrabWalkClock,
  ends: readonly IEnd[],
): IAutoMovieMotionHumanContactWindow[] {
  const out: IAutoMovieMotionHumanContactWindow[] = [];
  for (const end of ends) {
    let start: number = clock.settled;
    for (let k: number = 0; k < clock.cycles; ++k) {
      const lift: number = clock.at(k + end.phase);
      const land: number = clock.at(k + end.phase + 0.5);
      if (lift > start)
        out.push({
          part: end.part,
          kind: "plant",
          start: start / clock.end,
          end: lift / clock.end,
          support: { kind: "ground" },
        });
      start = land;
    }
    out.push({
      part: end.part,
      kind: "plant",
      start: start / clock.end,
      end: 1,
      support: { kind: "ground" },
    });
  }
  return out;
}
