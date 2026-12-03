import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

export namespace crabWalkClock {
  /** The distance and whole stride count of an entry-local displacement. */
  export interface IRoute {
    distance: number;
    cycles: number;
  }

  /** Measure the horizontal route before laying out its contact times. */
  export function route(to: IAutoMovieVector3, stature: number): IRoute {
    const distance: number = Math.hypot(to.x, to.z);
    return { distance, cycles: cycleCount(distance, stature) };
  }

  /*
   * The crab walk's clock: whole stride cycles over the travel, the body settling
   * onto its supports first, the travel's progress in cycles following one
   * minimum-jerk trajectory (Flash and Hogan 1985) so the crawl leaves and arrives at
   * rest.
   * Parameter route: The measured distance and whole stride count.
   * Parameter timing: The act's clock from the settled pose to the arrival.
   * Returns: The clock.
   */
  export function prepare(
    { distance, cycles }: IRoute,
    timing: ITiming,
  ): IClock {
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

  /*
   * How long the body takes to settle onto its four supports, seconds:
   * authored.
   */
  export const SETTLE: number = 0.8;

  /*
   * A stride's length, in statures: authored.
   */
  export const STRIDE: number = 0.18;

  /*
   * How long one stride cycle takes, seconds: authored, a slow crawl.
   */
  export const CYCLE: number = 0.9;

  /*
   * How high a swinging end lifts, metres: authored.
   */
  export const LIFT: number = 0.06;

  /*
   * The halvings of a cycle's second: 40 leave 2^-40 of the plan's length.
   */
  const HALVINGS: number = 40;

  interface ITiming {
    settled: number;
    arrived: number;
    end: number;
    /*
     * The travel's ratio at a time.
     */
    ratio: (t: number) => number;
  }

  /*
   * The crawl's timing.
   */
  export interface IClock {
    /*
     * The whole stride cycles over the travel.
     */
    cycles: number;

    /*
     * One stride, metres.
     */
    stride: number;

    /*
     * The plan's end, seconds.
     */
    end: number;

    /* The start of the travel, seconds. */
    settled: number;

    /*
     * The travel's progress at a time, in cycles.
     */
    progress: (t: number) => number;

    /*
     * The time the progress reaches a cycle count.
     */
    at: (cycle: number) => number;
  }

  /*
   * One end of the crawl as the clock reads it.
   */
  interface IEnd {
    /*
     * The contact part at the end.
     */
    part: IAutoMovieMotionHumanContactWindow["part"];

    /*
     * Its phase in the stride cycle: 0 for the right hand and the left foot,
     * one half for the other pair, the diagonal sequence of a quadrupedal walk
     * (Hildebrand 1965).
     */
    phase: number;
  }

  export function cycleCount(distance: number, stature: number): number {
    return Math.max(1, Math.ceil(distance / (STRIDE * stature)));
  }

  /*
   * Where an end stands along the travel at a progress, in strides, and how
   * high it lifts: it swings over the first half of each of its cycles, on a
   * minimum-jerk trajectory lifted on a half sine, and stands over the second.
   * Parameter clock: The crawl's clock.
   * Parameter phase: The end's phase.
   * Returns: The reader of the strides walked and the lift, metres, at the
   * progress, cycles.
   */
  export function prepareStep(
    clock: Pick<IClock, "cycles">,
    phase: number,
  ): (progress: number) => readonly [number, number] {
    const { cycles }: Pick<IClock, "cycles"> = clock;
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (progress: number): readonly [number, number] => {
      const c: number = progress - phase;
      if (c <= 0) return [0, 0];
      const k: number = Math.floor(c);
      const f: number = c - k;
      if (k >= cycles) return [cycles, 0];
      if (f >= 0.5) return [k + 1, 0];
      const eased: number = share(f / 0.5);
      return [k + eased, Math.sin(Math.PI * eased) * LIFT];
    };
  }

  /*
   * Each end's plant windows: it bears from the settle to its first swing,
   * between its swings, and from its last landing to the end.
   * Parameter clock: The crawl's clock.
   * Parameter ends: The ends.
   * Returns: The windows, as shares of the plan.
   */
  export function contacts(
    clock: IClock,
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
}
