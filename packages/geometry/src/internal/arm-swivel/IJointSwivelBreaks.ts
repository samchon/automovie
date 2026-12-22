import type { ISwivelBreak } from "./ISwivelBreak";

/** Where one joint's admission may change over a swivel turn. */
export interface IJointSwivelBreaks {
  /** Every swivel where an excess may equal the tolerance. */
  readonly breaks: readonly ISwivelBreak[];

  /** Swivels where an excess may be least, read only when none is admitted. */
  readonly turning: () => readonly number[];
}
