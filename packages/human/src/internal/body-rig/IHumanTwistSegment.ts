/** A segment that spreads its twist over helpers: a limb, a neck or a tail. */
export interface IHumanTwistSegment {
  /** The segment's bone, whose skin the helpers share. */
  readonly start: string;

  /** The bone whose joint ends the segment. */
  readonly tip: string;

  /**
   * The bone the segment's own twist is measured from, or `null` when the
   * segment keeps its own twist whole.
   */
  readonly parent: string | null;

  /** Whether the segment takes up the twist of the bone at its tip. */
  readonly spreadsEnd: boolean;

  /**
   * Whether the segment's bone already carries the tip's twist. SOMA-X has no
   * such segment: this is our adaptation.
   *
   * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): the twist segment, here
   * adapted
   */
  readonly carriesEnd: boolean;

  /**
   * Each helper's place from the segment's start, 0, to its tip, 1, rising. Any number.
   *
   * Left out, the twist is even over the whole length: one helper stands at each end, and the skin
   * between them turns by its share of the way. A blend of dual quaternions is a rigid turn the
   * shorter way round, so the limb keeps its thickness between them while the two are turned apart
   * by less than half a turn.
   */
  readonly fractions?: readonly number[];
}
