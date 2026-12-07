/**
 * A bone's difference, its length and how far the length misses its own.
 */
export interface IInteractionMeshBoneRead {
  dx: number;
  dy: number;
  dz: number;
  length: number;
  miss: number;
}
