import type { ICrabWalkRoute } from "./ICrabWalkRoute";
import type { ICrabWalkClock } from "./ICrabWalkClock";

/**
 * The crab walk's clock: whole stride cycles over the travel, the body settling
 * onto its supports first, the travel's progress in cycles following one
 * minimum-jerk trajectory (Flash and Hogan 1985) so the crawl leaves and arrives at
 * rest.
 * Parameter route: The measured distance and whole stride count.
 * Parameter timing: The act's clock from the settled pose to the arrival.
 * Returns: The clock.
 */
export function prepareCrabWalkClock(
  { distance, cycles }: ICrabWalkRoute,
  timing: ITiming,
): ICrabWalkClock {
  const progress: (t: number) => number = (t: number): number =>
    cycles * timing.ratio(t);
  return {
    cycles,
    stride: distance / cycles,
    end: timing.end,
    settled: timing.settled,
    progress,
    at: (cycle: number): number => {
      if (cycle === 0) return timing.settled;
      if (cycle === cycles) return timing.arrived;
      // Invert the advancing phase only when placing the contact windows.
      let start: number = timing.settled;
      let end: number = timing.arrived;
      for (let k: number = 0; k < HALVINGS; ++k) {
        const t: number = (start + end) / 2;
        if (progress(t) < cycle) start = t;
        else end = t;
      }
      return end;
    },
  };
}

/**
 * The halvings of a cycle's second: 40 leave 2^-40 of the plan's length.
 */
const HALVINGS: number = 40;

interface ITiming {
  settled: number;
  arrived: number;
  end: number;
  /**
   * The travel's ratio at a time.
   */
  ratio: (t: number) => number;
}
