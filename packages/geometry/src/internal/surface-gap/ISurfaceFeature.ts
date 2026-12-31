import type { ISurfaceBend } from "./ISurfaceBend";

/** What one convex part of a surface has in the plane of touch: a corner, an edge or a face. */
export interface ISurfaceFeature {
  /**
   * Its corners from the place of the gap along both directions of the plane, metres. Three or
   * more run counter-clockwise about the normal from A to B.
   */
  readonly points: Float64Array;
  /** Their least and greatest coordinates. */
  readonly box: readonly [number, number, number, number];
  readonly bend: ISurfaceBend;
  /** Sine of the angle between the normal and the axis of its disc, 1 without a disc. */
  readonly lean: number;
  /** Metres a radian by which {@link bend} changes at most for each radian of the normal, up to half of {@link lean}. */
  readonly sway: number;
  /** Radians by which an edge or a face may stand off the plane. */
  readonly tilt: number;
  /** Whether the points stand for the rim of a disc. */
  readonly round: boolean;
  /** Radius around the part, metres. */
  readonly size: number;
  /** Height within which its corners count as one feature, metres. */
  readonly slack: number;
}
