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
  /** Breadth of the helix. */
  readonly rim: number;
  readonly concha: IHumanEar.IConcha;
  /** Edge that rolls away from the head, at a share of its course from over the concha round the ear into the lobule. */
  helix(share: number): IHumanEar.IHelix;
  /** How far the edge at a place on the outline is the helix, from none to one. */
  rolled(side: "front" | "back", up: number): number;
  /** The point on the person. */
  place(back: number, up: number, out: number): AutoMovieVector3Tuple;
}
export namespace IHumanEar {
  /** One place of the helix. */
  export interface IHelix {
    /** Its middle, back and up. */
    readonly at: readonly [back: number, up: number];
    /** Unit way from the outline to the middle of the ear. */
    readonly inward: readonly [back: number, up: number];
    /** How far its crest stands out. */
    readonly crest: number;
  }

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
