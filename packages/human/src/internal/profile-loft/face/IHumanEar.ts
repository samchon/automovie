import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Auricle of the left ear on its own axes in millimetres: `back` from the
 * tragion across the ear, `up` along its long axis and `out` from the head.
 */
export interface IHumanEar {
  /** Lowest and highest place along the long axis. */
  readonly from: number;
  readonly to: number;
  /** Front and back edge of the auricle at a height along the axis. */
  span(up: number): readonly [front: number, back: number];
  /** How far the skin that looks away from the head stands out, over the concha as if that were filled. */
  face(back: number, up: number): number;
  /** How far the skin that looks at the head stands out, where the auricle has its whole thickness. */
  rear(back: number, up: number): number;
  readonly thickness: number;
  readonly concha: IHumanEar.IConcha;
  /** The point on the person. */
  place(back: number, up: number, out: number): AutoMovieVector3Tuple;
}
export namespace IHumanEar {
  /** Bowl before the ear canal. */
  export interface IConcha {
    readonly from: number;
    readonly to: number;
    /** Walls at a height along the axis. */
    walls(up: number): readonly [front: number, back: number];
    /** How far its floor stands out, at the nearest place in it. */
    floor(back: number, up: number): number;
  }
}
