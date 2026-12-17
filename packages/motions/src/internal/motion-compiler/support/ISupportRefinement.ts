/** What {@link refineSupportKeys} reads of a supported motion. */
export interface ISupportRefinement<Key, Read, Fault> {
  /** The fitted keys, in time order. */
  keys: readonly Key[];

  /** The motion the keys display; absent when it is refused. */
  play: (keys: readonly Key[]) => Read | undefined;

  /** What the motion breaks from one key to the next; absent when it holds. */
  fault: (read: Read, from: Key, to: Key) => Fault | undefined;

  /**
   * The posture fitted at a second between two keys, against what broke there;
   * absent when none mends it.
   */
  between: (
    read: Read,
    from: Key,
    to: Key,
    time: number,
    fault: Fault,
  ) => Key | undefined;

  /**
   * The second a span is checked and divided at; absent when no displayed
   * frame lies inside it. When left out, a span longer than two frames is
   * divided at its middle.
   */
  split?: (from: Key, to: Key) => number | undefined;

  /** Whether two spans between the same postures rest on the same supports. */
  alike: (
    a: { from: Key; to: Key },
    b: { from: Key; to: Key },
  ) => boolean;
}
