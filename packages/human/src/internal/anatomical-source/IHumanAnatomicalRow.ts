import type { IHumanAnatomicalRequest } from "./IHumanAnatomicalRequest";

/** A retained material point after trimming and skin compaction. */
export interface IHumanAnatomicalRow extends IHumanAnatomicalRequest {
  /**
   * Owner ordinal or independent part index.
   *
   * @type int64
   * @minimum 0
   */
  readonly owner: number;
  /**
   * Vertex ordinal in the final body or part.
   *
   * @type int64
   * @minimum 0
   */
  readonly vertex: number;
  /** Independent part name for the prepared skin reader, null for the body. */
  readonly part: string | null;
  /** Raw station in mm and phase in radians before skin normalization. */
  readonly chart: readonly [number, number] | null;
}
