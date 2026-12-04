import type { IAutoMovieMotionHumanCrawl } from "@automovie/interface";

/*
 * Shared crawl measurements. The support planner uses the same hand lift.
 */
export namespace CrawlData {
  export const KINDS = [
    "knees",
    "bear",
    "inchworm",
  ] as const satisfies readonly IAutoMovieMotionHumanCrawl.Kind[];

  // Opposite hand and knee swing together, half a cycle from the other pair.
  export const PHASES: Readonly<
    Record<IAutoMovieMotionHumanCrawl.Limb, number>
  > = {
    leftHand: 0,
    rightKnee: 0,
    rightHand: 0.5,
    leftKnee: 0.5,
  };

  // Provisional measures for the diagonal cycle.
  export const CYCLE: number = 1.2;
  export const STRIDE: number = 0.6;
  export const DUTY: number = 0.6;
  export const LIFT: number = 0.04;
  export const KNEE_LIFT: number = 0.02;
  export const HOVER: number = 0.05;
  export const ARM: number = 0.98;
  export const DOWN: number = 1.5;
}
