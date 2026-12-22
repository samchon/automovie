/** One named UV or semantic chart's assigned face indices. */
export interface IMeshChartAssignment {
  readonly chartId: string;
  readonly faceIndices: Int32Array | readonly number[];
}
