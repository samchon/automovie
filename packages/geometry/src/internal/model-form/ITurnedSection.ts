/**
 * Integrals over a flat section beside the axis that it turns about, where `out` is the
 * distance from the axis and `up` the height above `base`.
 */
export interface ITurnedSection {
  /** Height in the shape's frame from which `up` counts. */
  readonly base: number;

  readonly out: number;
  readonly outOut: number;
  readonly outOutOut: number;
  readonly outUp: number;
  readonly outUpUp: number;
  readonly outOutUp: number;
}
