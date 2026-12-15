import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** The contracts of an operated part's place. */
export namespace IAutoMovieMotionHumanOperateState {
  /**
   * The moving part's place at a progress of its movement.
   * The part's place at rest: its point and outward normal.
   */
  export interface IAtPlace {
    /** Unoperated contact point in world metres. */
    point: IAutoMovieVector3;
    /** Unoperated surface normal in world coordinates. */
    normal: IAutoMovieVector3;
  }

  /**
   * The moving part's place at a progress of its movement.
   * The point and the normal, and the roll about the normal in
   * degrees.
   */
  export interface IAtResult {
    /** Operated contact point in world metres. */
    point: IAutoMovieVector3;
    /** Operated surface normal in world coordinates. */
    normal: IAutoMovieVector3;
    /** Knob rotation in degrees; zero for mechanisms without knob roll. */
    roll: number;
  }
}
