import type { HumanHipSizes } from "./HumanHipSizes";

/** The hip of a drawn body from the middle of the thigh to the waist, in millimetres. */
export interface IHumanTestHip {
  /** Height at which the skin of the hip lies farthest behind. */
  readonly seat: number;

  /** Girth, breadth and depth at that height. */
  readonly sizes: HumanHipSizes;

  /** Girth halfway between the asked seat and the waist. */
  readonly highHip: number;

  /** The sharpest turn of the outline in each direction. */
  readonly turns: readonly IHumanTestHip.ITurn[];

  /** The course of the hip from the fold of the buttock to the waist. */
  readonly course: readonly IHumanTestHip.ILevel[];
}
export namespace IHumanTestHip {
  export interface ITurn {
    /** Degrees from the side to the front. */
    readonly line: number;
    readonly level: number;

    /** Change of the slope over 10 mm. */
    readonly change: number;
  }

  export interface ILevel {
    readonly level: number;
    readonly sizes: HumanHipSizes;

    /** The hindmost and the foremost skin. */
    readonly back: number;
    readonly front: number;

    /** Height of the thigh's skin over the trunk's in each direction. It is infinite where one of them has no skin. */
    readonly over: readonly number[];
  }
}
