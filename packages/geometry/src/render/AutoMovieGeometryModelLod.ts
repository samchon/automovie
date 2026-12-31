import type { IProjectedMeshErrorView } from "../internal/mesh-reduction/IProjectedMeshErrorView";
import type { ICertifiedModelLod } from "../internal/model-lod/ICertifiedModelLod";
import type { ICertifiedModelLodRequest } from "../internal/model-lod/ICertifiedModelLodRequest";
import type { ICertifiedModelLodSelection } from "../internal/model-lod/ICertifiedModelLodSelection";
import type { ICertifiedModelLodTier } from "../internal/model-lod/ICertifiedModelLodTier";
import { prepareCertifiedModelLod } from "../internal/model-lod/prepareCertifiedModelLod";
import { selectCertifiedModelLod } from "../internal/model-lod/selectCertifiedModelLod";

/** Camera-independent certified model LOD preparation and deterministic view selection (#8763). */
export namespace AutoMovieGeometryModelLod {
  export type IRequest = ICertifiedModelLodRequest;
  export type IPrepared = ICertifiedModelLod;
  export type ITier = ICertifiedModelLodTier;
  export type ISelection = ICertifiedModelLodSelection;
  export type IView = IProjectedMeshErrorView;

  /**
   * Prepare camera-independent geometric LOD tiers for profitable models.
   * Compatible parts share a reduction source across thresholds and retries.
   * Each tier preserves source stream precision, meets the model-space error
   * budget and reduces both triangle and upload byte counts. No tier has more
   * triangles than a finer one, and a threshold that reduces nothing further
   * adds none. A model below its reuse demand is measured and never reduced.
   */
  export function prepare(request: IRequest): IPrepared {
    return prepareCertifiedModelLod(request);
  }

  /**
   * Deterministically select the coarsest tier certified for every view, falling back to full original.
   *
   * A certificate covers the scale of each part and is stated in the space of the model. Views
   * are stated there too. A caller that draws the model under a further scale divides depths,
   * extents and the deformation margin by its greatest factor, and multiplies orthographic
   * focal scales by it. A normal turns by up to the greatest factor over the least more under
   * that scale, so the caller divides the normal limit by this ratio.
   */
  export function select(
    prepared: IPrepared,
    views: IView | readonly IView[],
  ): ISelection {
    return selectCertifiedModelLod(prepared, views);
  }
}
