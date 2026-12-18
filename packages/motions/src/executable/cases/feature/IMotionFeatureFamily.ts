import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** One family's cases, or why it could not state them. */
export interface IMotionFeatureFamily {
  /** The family's name. */
  family: string;

  /** Its cases; none when it failed. */
  cases: readonly IMotionFeatureCase[];

  /** What stopped it, such as a stock model that cannot be built. */
  failure?: Error;
}
