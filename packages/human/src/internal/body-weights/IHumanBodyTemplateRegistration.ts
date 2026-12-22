import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import type { IHumanThinPlateSpline } from "../thin-plate-spline/IHumanThinPlateSpline";
import type { IHumanBodyWeightTemplate } from "./IHumanBodyWeightTemplate";

/** A body weight template registered on one skeleton's rest joints. */
export interface IHumanBodyTemplateRegistration {
  /** The decoded template. */
  readonly template: IHumanBodyWeightTemplate;

  /** The spline that carries the template's bind frame onto the skeleton's. */
  readonly spline: IHumanThinPlateSpline;

  /** The template's registered vertices, xyz triples in metres. */
  readonly positions: Float64Array;

  /** Area-weighted donor normals after fitting the template. */
  readonly normals: Float64Array;

  /** The closest point query over the registered surface. */
  readonly surface: IHumanTongueLiningQuery;

  /**
   * Optional exact nearest-surface hits recorded during body-weight transfer
   * for unreflected (`z >= 0`) vertices within the match radius, reusable by
   * `bindHumanBodyCorrectives` to avoid duplicate BVH searches.
   */
  readonly nearest?: {
    readonly triangles: Int32Array;
    readonly points: Float64Array;
    readonly distances: Float64Array;
  };
}
