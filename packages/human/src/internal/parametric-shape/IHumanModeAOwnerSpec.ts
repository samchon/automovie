import type {
  IAutoMovieLoftRelief,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";

/**
 * Bake-time declaration of one surface owner the analytic evaluator serves:
 * the family's axis at the reference bake, the observed station domain the
 * bake normalized into [0, 1] (or an analytic search bracket for geometric
 * domain recovery when loaded from a normalized skin archive), and the relief
 * windows whose vertices have no per-vertex closed form under wall scaling.
 *
 * Only trunk and limb wall families qualify: their surfaces scale as
 * `a(s) f_u`, `b(s) f_v` about the section frame under the native source
 * law. Owners absent from the served set — port bands and joins, which are
 * G2 blend surfaces between two families, and the breast, nose, nostril and
 * ear root families, whose surfaces are carried by port attachments — are
 * reported uncovered with reason `unmapped-owner`.
 */
export interface IHumanModeAOwnerSpec {
  /**
   * The family's axis at the reference bake, read in material stations
   * (millimetres): the same axis the realized master's surface was lofted
   * on. Fixed for the master topology's lifetime.
   */
  reference: IAutoMovieViewAxis.IAxis;

  /**
   * The owner's observed material-station domain in millimetres over the
   * realized master vertices, exactly as used at the bake to normalize each
   * vertex station into [0, 1]. When omitted, Mode A reads `master.stationDomains`
   * if supplied, or recovers the observed domain geometrically via
   * `searchDomain`.
   */
  domain?: IHumanModeAStationDomain;

  /**
   * Analytic station bracket in millimetres containing the owner's surviving
   * vertices, used by `recoverHumanModeAStationDomain` when neither `domain`
   * nor `master.stationDomains` supplies observed bounds (for example on a
   * trimmed master LOD restored from an archive that stores only `[0, 1]`
   * normalized coordinates).
   */
  searchDomain?: IHumanModeAStationDomain;

  /**
   * Relief and feature windows inside which Mode A does not serve vertices.
   * A relief is a height field over its station/phase window whose control
   * net must be re-lofted under a shape change, so no closed-form wall
   * scaling reproduces it; vertices inside are excluded from evaluation and
   * keep their master rest positions. A window is structurally a relief's
   * own `stations`/`phases` pair, so a baked family's reliefs pass directly.
   * Phase windows follow the relief convention: the endpoint difference
   * wraps to one turn, and equal endpoints or a whole-turn difference select
   * the full turn.
   */
  exclusions?: readonly Pick<IAutoMovieLoftRelief, "stations" | "phases">[];
}
