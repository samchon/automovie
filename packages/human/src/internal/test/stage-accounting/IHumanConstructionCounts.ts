/**
 * Disjoint operation and resource counts across detached and registered Human
 * construction paths.
 *
 * Each interval is charged once to its active owner so nested stages are never
 * double-counted. Contour replay counters default to zero and record only
 * observed restarts from `contourLoftComposition` without assuming any ran.
 */
export interface IHumanConstructionCounts {
  readonly path: "detached" | "registered";
  readonly scenario: "cold" | "repeat" | "oneSideEdit" | "undo" | "paintOnly";
  readonly sketchFits: number;
  readonly surfaces: number;
  readonly registrations: number;
  readonly oralLinings: number;
  readonly finalNormals: number;
  readonly armSketches: number;
  readonly headLayouts: number;
  readonly solidPreparations: number;
  readonly survivingNeighbors: number;
  readonly samples: number;
  readonly contourCellsBypassed: number;
  readonly contourClearRunsFound: number;
  readonly contourClearRunsSpliced: number;
  readonly contourReplays: {
    readonly spliceFailed: number;
    readonly missingMirrorTwin: number;
    readonly nonmanifoldSplice: number;
    readonly turnedFacesAfterSplice: number;
  };
  readonly skinBodyMeshes: number;
  readonly oralPieces: number;
  readonly sealingPasses: number;
  readonly trimPasses: number;
  readonly bindPasses: number;
  readonly contactPasses: number;
  readonly chartSplits: number;
  readonly appearancePasses: number;
  readonly modelAssemblies: number;
  readonly modelForms: number;
  readonly drawSkins: number;
  readonly hostBuilds: number;
  readonly cacheHits: number;
  readonly archiveHits: number;
  readonly gcEvents: number;
  readonly peakMemoryBytes: number;
}
