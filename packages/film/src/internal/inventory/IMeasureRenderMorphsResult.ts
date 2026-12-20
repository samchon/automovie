/** Summed runtime CSR sparse morph GPU texture counts and bytes. */
export interface IMeasureRenderMorphsResult {
  /** Total GPU texture allocations across all drawn morphed parts. */
  readonly textures: number;

  /** Total declared uncompressed resident GPU texture bytes. */
  readonly bytes: number;
}
