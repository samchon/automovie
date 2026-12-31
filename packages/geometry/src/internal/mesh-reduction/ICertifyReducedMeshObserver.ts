/**
 * Optional observer hooks for certifying reduced meshes against their source.
 */
export interface ICertifyReducedMeshObserver {
  readonly onTreeBuild?: (
    side: "source" | "reduced",
    triCount: number,
    nodeCount: number,
  ) => void;
  readonly onNodeVisit?: (side: "source" | "reduced") => void;
  readonly onPrimitiveTest?: (side: "source" | "reduced") => void;
}
