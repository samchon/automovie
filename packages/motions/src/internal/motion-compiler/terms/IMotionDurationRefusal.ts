import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/**
 * A fixed length lies outside what the path admits: shorter than its fastest
 * traversal, or longer than its slowest.
 */
export interface IMotionDurationRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "duration";

  /** The asked length, seconds. */
  readonly seconds: number;

  /** The path's least length, seconds. */
  readonly least: number;

  /** The path's greatest length, seconds; unbounded when null. */
  readonly greatest: number | null;
}
