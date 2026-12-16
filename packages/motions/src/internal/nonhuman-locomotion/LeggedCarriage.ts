import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";

/** A partial pose for one site whose ancestry needs no limb or tail channels. */
export type LeggedCarriage<Link extends string> =
  (site: string) => IAutoMovieMotionEntityPlan<Link>["pose"] | undefined;
