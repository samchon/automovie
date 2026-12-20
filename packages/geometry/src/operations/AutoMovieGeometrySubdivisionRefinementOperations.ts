import { admitSubdivisionCage as internalAdmitSubdivisionCage } from "../internal/subdivision-refinement/admitSubdivisionCage";
import { buildSubdivisionTopology as internalBuildSubdivisionTopology } from "../internal/subdivision-refinement/buildSubdivisionTopology";
import { decaySubdivisionSharpness as internalDecaySubdivisionSharpness } from "../internal/subdivision-refinement/decaySubdivisionSharpness";
import { refineSubdivisionLevel as internalRefineSubdivisionLevel } from "../internal/subdivision-refinement/refineSubdivisionLevel";
import { refineSubdivisionPoints as internalRefineSubdivisionPoints } from "../internal/subdivision-refinement/refineSubdivisionPoints";
import { refineSubdivisionUvs as internalRefineSubdivisionUvs } from "../internal/subdivision-refinement/refineSubdivisionUvs";
import { subdivisionEdgeSmoothness as internalSubdivisionEdgeSmoothness } from "../internal/subdivision-refinement/subdivisionEdgeSmoothness";
import { subdivisionVertexMask as internalSubdivisionVertexMask } from "../internal/subdivision-refinement/subdivisionVertexMask";

/** Shared subdivision refinement operations. */
export namespace AutoMovieGeometrySubdivisionRefinementOperations {
  export const admitSubdivisionCage = internalAdmitSubdivisionCage;
  export const buildSubdivisionTopology = internalBuildSubdivisionTopology;
  export const decaySubdivisionSharpness = internalDecaySubdivisionSharpness;
  export const refineSubdivisionLevel = internalRefineSubdivisionLevel;
  export const refineSubdivisionPoints = internalRefineSubdivisionPoints;
  export const refineSubdivisionUvs = internalRefineSubdivisionUvs;
  export const subdivisionEdgeSmoothness = internalSubdivisionEdgeSmoothness;
  export const subdivisionVertexMask = internalSubdivisionVertexMask;
}
