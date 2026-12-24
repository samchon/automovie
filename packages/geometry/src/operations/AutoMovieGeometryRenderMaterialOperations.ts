import type { IRenderMaterialCandidate as internalIRenderMaterialCandidate } from "../internal/render-material/IRenderMaterialCandidate";
import type { IRenderMaterialResolution as internalIRenderMaterialResolution } from "../internal/render-material/IRenderMaterialResolution";
import { prepareRenderMaterialTable as internalPrepareRenderMaterialTable } from "../internal/render-material/prepareRenderMaterialTable";
import { renderAlphaMode as internalRenderAlphaMode } from "../internal/render-material/renderAlphaMode";
import { resolveRenderMaterialCandidates as internalResolveRenderMaterialCandidates } from "../internal/render-material/resolveRenderMaterialCandidates";

/** Shared render material operations. */
export namespace AutoMovieGeometryRenderMaterialOperations {
  export type IRenderMaterialCandidate = internalIRenderMaterialCandidate;
  export type IRenderMaterialResolution = internalIRenderMaterialResolution;
  export const renderAlphaMode = internalRenderAlphaMode;
  export const resolveRenderMaterialCandidates = internalResolveRenderMaterialCandidates;
  export const prepareRenderMaterialTable = internalPrepareRenderMaterialTable;
}
