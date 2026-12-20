import type { IAutoMovieVector3 } from "@automovie/interface";

/** A Minkowski difference support point: a hull vertex less a segment end. */
export interface IHullSegmentVertex {
  /** The difference, in metres. */
  w: IAutoMovieVector3;
  /** The hull vertex's index. */
  vertex: number;
  /** The segment end's parameter, 0 or 1. */
  end: number;
  /** The support record's slot in this workspace. */
  slot: number;
}
