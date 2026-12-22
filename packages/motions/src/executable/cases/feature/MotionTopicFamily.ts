import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * One family of cases that states its own inputs: its name in the report, and
 * a loader that imports its file only when the family is listed.
 */
export type MotionTopicFamily = readonly [
  family: string,
  cases: () => Promise<readonly IMotionFeatureCase[]>,
];
