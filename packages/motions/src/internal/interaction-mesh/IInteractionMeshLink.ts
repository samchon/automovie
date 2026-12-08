/**
 * A contact or bone between two mesh points, by its offset from the first.
 */
export interface IInteractionMeshLink {
  from: number;
  to: number;
  by: readonly number[];
}
