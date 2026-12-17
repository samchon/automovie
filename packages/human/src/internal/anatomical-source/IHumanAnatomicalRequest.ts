import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";

/**
 * One requested source row. Loft rows address the raw construction mesh.
 * A landmark on a mouth part addresses that part's independent buffer.
 */
export interface IHumanAnatomicalRequest {
  readonly generation: symbol;
  readonly source: IHumanAnatomicalSource;
  /**
   * Vertex ordinal before body compaction or within the independent part.
   *
   * @type int64
   * @minimum 0
   */
  readonly raw: number;
  readonly consumer: "pose" | "contact" | "measurement";
}
