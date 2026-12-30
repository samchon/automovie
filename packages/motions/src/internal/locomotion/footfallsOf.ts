import type { AutoMovieBodySide } from "@automovie/interface";

/**
 * Wire each authored departure to the contact already open on that side.
 *
 * Both initial contacts come first, followed by landings in declaration order.
 * The two open contacts at the end have no departure in this course.
 */
export function footfallsOf<Step>(
  steps: readonly footfallsOf.IStep<Step>[],
): footfallsOf.IFootfalls<Step> {
  // The course and its before/after views share each stand. Only its release
  // is open during assembly, until that foot leaves the ground again.
  type Stand = footfallsOf.IStand<Step> & { to: string | null };
  const left: Stand = { side: "left", step: null, from: "begin", to: null, after: 0 };
  const right: Stand = { side: "right", step: null, from: "begin", to: null, after: 0 };
  const stands = [left, right];
  let pair = { left, right };
  const after = [pair];
  for (const { side, step, departure, landing } of steps) {
    pair[side].to = departure;
    const next: Stand = { side, step, from: landing, to: null, after: after.length };
    stands.push(next);
    pair = { ...pair, [side]: next };
    after.push(pair);
  }
  return { stands, after };
}
export namespace footfallsOf {
  /** A single step with both boundary names supplied by the course. */
  export interface IStep<Step> {
    readonly side: AutoMovieBodySide;
    readonly step: Step;
    readonly departure: string;
    readonly landing: string;
  }

  /** One position of a foot, including its initial position. */
  export interface IStand<Step> {
    readonly side: AutoMovieBodySide;
    readonly step: Step | null;
    readonly from: string;
    /** Number of completed steps when this foot came down. */
    readonly after: number;
    readonly to: string | null;
  }

  export interface IFootfalls<Step> {
    readonly stands: readonly IStand<Step>[];
    readonly after: readonly Readonly<Record<AutoMovieBodySide, IStand<Step>>>[];
  }
}
