import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

/** Which frame of a relation is the end of a chain, and which one it stands on. */
export interface IContactSides {
  /** Whether the end is frame `a` of the relation. Else it is `b`. */
  readonly first: boolean;

  /** The frame of the end. */
  readonly tip: IAutoMovieResolvedFrameFixed;

  /** Number of the end in its rig. */
  readonly end: number;

  /** Its chain. */
  readonly chain: IAutoMovieResolvedRig.IEnd;

  /** The frame it stands on. */
  readonly ground: IAutoMovieResolvedFrame;

  /** Whether that frame is the end of a chain too, so that it comes to meet this one. */
  readonly follows: boolean;
}
