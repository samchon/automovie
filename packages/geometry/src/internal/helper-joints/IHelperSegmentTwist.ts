import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The twist channels one limb segment spreads over its helpers. */
export interface IHelperSegmentTwist {
  /** The segment's bone. */
  start: IHelperSegmentTwist.IBone;

  /** The bone the segment's own twist is measured from; `null` for none. */
  parent: IHelperSegmentTwist.IBone | null;

  /** The bone whose twist the segment takes up; `null` for none. */
  end: IHelperSegmentTwist.IBone | null;

  /** Whether the segment's bone already carries its far end's twist. */
  carriesEnd: boolean;

  /** The segment's helpers. */
  helpers: {
    /** The helper's place in the skeleton's list. */
    slot: number;

    /** The helper's place along the segment, 0 to 1. */
    fraction: number;
  }[];
}
export namespace IHelperSegmentTwist {
  export interface IBone {
    /** Index in the humanoid bone order. */
    index: number;

    /** The segment's rest frame in this bone's rest frame. */
    align: IAutoMovieQuaternion;
  }
}
