/**
 * The speeds below those of both ends to which a course may fall between them, and its
 * seconds there.
 */
export interface IJerkDips {
  /** Least speed from which on up to the lower end every speed is possible. */
  readonly upper: number;

  /** Seconds of the course at `upper`, infinity when that is 0. */
  readonly until: number;

  /** Greatest speed below which every speed is possible again, or `null` when none is. */
  readonly lower: number | null;

  /** Seconds of the course at `lower`. */
  readonly again: number;
}
