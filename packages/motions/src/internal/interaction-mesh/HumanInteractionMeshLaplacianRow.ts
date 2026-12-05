/**
 * A sparse row of the Laplacian over point indices.
 */
export type HumanInteractionMeshLaplacianRow = IRowItem[];

type IRowItem = { point: number; value: number };
