// Solid vertical interval in integer height units. Only the top can bear
// an agent. The caller supplies that decision, never an inferred slope.
export interface IVoxelSpan {
  readonly bottom: number;
  readonly top: number;
  readonly walkable: boolean;
}
