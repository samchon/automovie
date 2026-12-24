import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** A segment that spreads its twist over helpers: a limb, a neck or a tail. */
export interface IHumanTwistSegment {
  /** The segment's bone, whose skin the helpers share. */
  readonly start: AutoMovieHumanoidBone;

  /** The bone whose joint ends the segment. */
  readonly tip: AutoMovieHumanoidBone;

  /**
   * The bone the segment's own twist is measured from, or `null` when the
   * segment keeps its own twist whole.
   */
  readonly parent: AutoMovieHumanoidBone | null;

  /** Whether the segment takes up the twist of the bone at its tip. */
  readonly spreadsEnd: boolean;

  /**
   * Whether the segment's bone already carries the tip's twist. SOMA-X has no
   * such segment: this is our adaptation.
   */
  readonly carriesEnd: boolean;

  /** Each helper's place from the segment's start, 0, to its tip, 1, rising. Any number. */
  readonly fractions: readonly number[];
}
