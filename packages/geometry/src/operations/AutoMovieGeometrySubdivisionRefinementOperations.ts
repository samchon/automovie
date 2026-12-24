import { admitSubdivisionCage as internalAdmitSubdivisionCage } from "../internal/subdivision-refinement/admitSubdivisionCage";
import { buildSubdivisionTopology as internalBuildSubdivisionTopology } from "../internal/subdivision-refinement/buildSubdivisionTopology";
import { decaySubdivisionSharpness as internalDecaySubdivisionSharpness } from "../internal/subdivision-refinement/decaySubdivisionSharpness";
import { evaluateSubdivisionLevel as internalEvaluateSubdivisionLevel } from "../internal/subdivision-refinement/evaluateSubdivisionLevel";
import { refineSubdivisionLevel as internalRefineSubdivisionLevel } from "../internal/subdivision-refinement/refineSubdivisionLevel";
import { refineSubdivisionPoints as internalRefineSubdivisionPoints } from "../internal/subdivision-refinement/refineSubdivisionPoints";
import { refineSubdivisionUvs as internalRefineSubdivisionUvs } from "../internal/subdivision-refinement/refineSubdivisionUvs";
import { subdivideSurface as internalSubdivideSurface } from "../internal/subdivision-refinement/subdivideSurface";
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
  /**
   * Evaluate a completed quad generating level at its existing topology.
   *
   * Each face in the input must have four corners. A level-zero quad cage
   * qualifies directly. Refine a polygonal cage once before passing its level
   * here. The result shares the level's face, position and UV buffers and
   * supplies limit positions, normals and source-face parameters.
   *
   * @param level Completed quad topology and its generating coordinates.
   * @returns Quad surface in the level's cage-local metre frame.
   * @throws Error for a nonquad input level or unresolved limit evaluation.
   */
  export const evaluateSubdivisionLevel = internalEvaluateSubdivisionLevel;

  /**
   * Refine polygon cages into ordered Catmull-Clark quads and evaluate their
   * limits.
   *
   * Choose one through six whole refinement levels. The first level emits one
   * quad per original corner. Each later level emits four per quad. Boundary
   * edges follow edge-only interpolation and semi-sharp crease weights decay as
   * refinement proceeds.
   *
   * The returned positions and limit positions are in cage-local metres. Limit
   * normals and indexed UVs are face-varying. UV chart boundaries stay pinned,
   * and the source-face parameters retain their cage identities. Unresolved
   * normals and unrepresentable output arithmetic throw.
   *
   * @param props The authored cage and number of refinement levels.
   * @returns The generated surface with positions, normals, UVs and parameters.
   */
  export const subdivideSurface = internalSubdivideSurface;
}
