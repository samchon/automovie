import type { AutoMovieBodySide } from "@automovie/interface";

/**
 * List the stands of both feet and the two that are down after each step.
 *
 * Both initial contacts come first, followed by landings in declaration order.
 * Every stand ends at the moment its author states, and none is looked for.
 */
export function footfallsOf<Step>(
  steps: readonly footfallsOf.IStep<Step>[],
  opening: footfallsOf.IOpening,
): footfallsOf.IFootfalls<Step> {
  type Stand = footfallsOf.IStand<Step>;
  const left: Stand = { side: "left", step: null, from: "begin", to: opening.left, after: 0 };
  const right: Stand = { side: "right", step: null, from: "begin", to: opening.right, after: 0 };
  const landed = steps.map(({ side, step, landing, until }, index): Stand => (
    { side, step, from: landing, to: until, after: index + 1 }));
  let pair: Readonly<Record<AutoMovieBodySide, Stand>> = { left, right };
  const after = [pair];
  for (const stand of landed) {
    pair = { ...pair, [stand.side]: stand };
    after.push(pair);
  }
  return { stands: [left, right, ...landed], after };
}
export namespace footfallsOf {
  /** Moment when each foot leaves its initial position. With null it stays. */
  export type IOpening = Readonly<Record<AutoMovieBodySide, string | null>>;

  /** A single step with its boundary names supplied by the course. */
  export interface IStep<Step> {
    readonly side: AutoMovieBodySide;
    readonly step: Step;
    readonly departure: string;
    readonly landing: string;

    /** Moment when this foot leaves that landing. With null it stays. */
    readonly until: string | null;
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
