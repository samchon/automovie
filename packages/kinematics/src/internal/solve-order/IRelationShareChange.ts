import type { ILeadPart } from "./ILeadPart";

/**
 * A share that goes over smoothly between leaders that follow each other.
 *
 * Each change is a step from 0 to 1, by `3u^2 - 2u^3` of its time. The leading side has its
 * `part` of the step of `gains`, or of 1 without one, less that of `yields`.
 */
export interface IRelationShareChange extends ILeadPart {
  /** The side that leads, 0 for `a` and 1 for `b`. */
  readonly side: 0 | 1;
}
