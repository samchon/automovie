import type { IAutoMovieDrivenCurve } from "@automovie/interface";

/**
 * A muscle's belly along one limb segment.
 *
 * Places run from the segment's far joint, 0, to its near joint, 1. Across the
 * segment they are shares of the limb's half extents there, outward and forward
 * of its middle, so one belly fits any limb.
 */
export interface IHumanMuscleBelly {
  /** Last part of the name of the morph target that shows the belly. */
  name: string;

  /** The belly's sections, by increasing `at`. */
  sections: readonly IHumanMuscleBelly.ISection[];

  /** Place of the thickest section, which does not move as the belly shortens. */
  peak: number;

  /** Share of its length by which the belly's middle shortens at full effort. */
  contraction: number;

  /** Share of the belly's lift that the skin above its middle takes. */
  gain: number;

  /** What `gain` grows by from the front and back of the limb to its flanks. */
  flank: number;

  /** Joint angles whose product is the effort, in the order far joint, near joint. */
  effort: readonly [far: IAutoMovieDrivenCurve, near: IAutoMovieDrivenCurve];
}
export namespace IHumanMuscleBelly {
  /** One section across a belly. */
  export interface ISection {
    /** Place along the segment. */
    at: number;

    /** Middle, outward. */
    out: number;

    /** Middle, forward. */
    front: number;

    /** Half width. */
    width: number;

    /** Half depth. */
    depth: number;
  }
}
