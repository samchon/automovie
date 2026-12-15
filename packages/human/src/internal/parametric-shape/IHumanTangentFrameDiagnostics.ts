/** Mutable per-call work counters accumulated inside `prepareHumanTangentFrameTransfer.transfer`. */
export interface IHumanTangentFrameDiagnostics {
  activeVerticesEvaluated: number;
  targetsReconstructed: number;
  entriesReconstructed: number;
}
