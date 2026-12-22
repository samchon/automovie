import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** The reference read at one instant. */
export interface IBodyInstant {
  /** The time it stands for. The left limit of a jump is read just before it. */
  readonly time: number;
  /** Whether something begins, ends or jumps here. */
  readonly event: boolean;
  /** Whether it is the left limit of its time. */
  readonly left: boolean;
  /** Where it was read. */
  readonly instant: Reader.IInstant;
  readonly subject: Reader.ISubject;
}
