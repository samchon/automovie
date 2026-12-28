import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Light that a cut's own hair leaves at each of its points. */
export interface IHumanHairShade {
  /** Share of the sky's light, point by point, from zero to one. */
  readonly sky: Float32Array;

  /**
   * Share of the sky's light at any place in the hair, by the same law as `sky`.
   *
   * @param x Forward place, figure metres.
   * @param y Upward place, figure metres.
   * @param z Rightward place, figure metres.
   */
  readonly open: (x: number, y: number, z: number) => number;

  /** Slope of the hair's density toward its open side, three numbers per point. */
  readonly tilts: Float32Array;

  /**
   * Share of the light that reaches a point of the skin through the hair over it.
   *
   * @param point Place of the skin, figure metres.
   * @param normal Unit outward normal there.
   */
  readonly reach: ((
    point: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
  ) => number) & {
    /** World-space AABB `[minX, minY, minZ, maxX, maxY, maxZ]` outside which `reach` equals 1. */
    readonly bounds?: readonly [number, number, number, number, number, number];
  };
}
