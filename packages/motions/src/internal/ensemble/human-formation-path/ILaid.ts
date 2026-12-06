import type { ILayResult } from "./ILayResult";

/**
 * A laid path frame.
 */
export interface ILaid {
  /**
   * The path's length, metres.
   */
  length: number;

  /**
   * The film second the frame stops at the end, or its last mark's second
   * when it ends at rest before it.
   */
  end: number;

  /**
   * The frame at a film second.
   *
   * @param t Film seconds.
   * @returns Its origin and heading.
   */
  at(t: number): ILayResult;
}
