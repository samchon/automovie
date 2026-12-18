/** A limb segment that spreads its twist over helpers, without a side. */
export interface IHumanTwistSegment {
  /** The segment's bone, whose skin the helpers share. */
  readonly start: "UpperArm" | "LowerArm" | "UpperLeg" | "LowerLeg";

  /** The bone whose joint ends the segment. */
  readonly tip: "LowerArm" | "Hand" | "LowerLeg" | "Foot";

  /**
   * The bone the segment's own twist is measured from, or `null` when the
   * segment keeps its own twist whole.
   */
  readonly parent: "Shoulder" | "UpperArm" | "hips" | null;

  /** Whether the segment takes up the twist of the bone at its tip. */
  readonly spreadsEnd: boolean;

  /**
   * Whether the segment's bone already carries the tip's twist. SOMA-X has no
   * such segment: this is our adaptation.
   */
  readonly carriesEnd: boolean;

  /** Each helper's place from the segment's start, 0, to its tip, 1. */
  readonly fractions: readonly number[];
}
