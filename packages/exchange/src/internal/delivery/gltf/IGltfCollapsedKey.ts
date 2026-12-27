/** Keys of one channel that rounded to the same float32 second and were merged. */
export interface IGltfCollapsedKey {
  /** Shot index in the joined batch. */
  readonly shot: number;

  /** Channel index in the shot's animation, or null for a shot visibility switch. */
  readonly channel: number | null;

  /** Channel index in the joined animation, or null when no animation channel remained. */
  readonly joinedChannel: number | null;

  /** Number of keys dropped by merging into the right-side key. */
  readonly count: number;

  /** First dropped key time in file seconds before float32 rounding. */
  readonly at: number;

  /** Rounded float32 second at which the keys collided. */
  readonly mergedTo: number;
}
