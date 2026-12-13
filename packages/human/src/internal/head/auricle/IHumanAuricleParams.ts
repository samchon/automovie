import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { IHumanAuricleConchaFloorParams } from "./IHumanAuricleConchaFloorParams";
import type { IHumanAuricleSuperiorTiltParams } from "./IHumanAuricleSuperiorTiltParams";

/**
 * Injectable parameter structure for constructing a ring-lofted human auricle
 * family (`IAutoMovieHumanConicLoft.IFamily`) from root ring over the helix
 * rim, scapha, antihelix, and concha wall down to a concave concha-floor pole.
 *
 * Basis and provisional status:
 * - Ring topology follows HM08 concentric ear rings (`Source`: MakeHuman /
 *   MPFB2 `base.obj` auricular ring topology).
 * - Outer auricle knot tables (`knots`, `values`) and radial/axial relief grids
 *   (`radiusRelief`, `heightRelief`) are injectable specimen presets (`Own` /
 *   `ESTIMATE`) pending full parametric ear-ridge and concha-wall generation.
 * - The concha-floor pole relief (`auricle.pole`) is synthesized procedurally
 *   by {@link buildHumanAuricleFamily} from `conchaFloor` rather than stored as
 *   an empirical point table.
 */
export interface IHumanAuricleParams {
  /** Family name, e.g. `"auricle"`. */
  readonly name: string;
  /** Straight or polyline path centres along the auricular axis, mm. */
  readonly centres: readonly AutoMovieVector3Tuple[];
  /** Chart reference `up` direction in the path frame. */
  readonly up: AutoMovieVector3Tuple;
  /** Authored conic section knot stations along the path, mm (strictly increasing). */
  readonly knots: readonly number[];
  /** Conic section field table (`12` rows for `limb(0)` layout x `knots.length`). */
  readonly values: readonly (readonly number[])[];
  /** Maximum phase arc-length pitch between adjacent loft columns, mm (`> 0`). */
  readonly pitch: number;
  /** Maximum ring tangent turn between adjacent loft columns, radians (`> 0`). */
  readonly turn: number;
  /** Radial displacement relief carrying ring radii beyond the base conic hull. */
  readonly radiusRelief: IAutoMovieLoftRelief;
  /** Axial displacement relief carrying helix, antihelix, scapha, and outer concha wall heights. */
  readonly heightRelief: IAutoMovieLoftRelief;
  /** Unit axis direction along which the synthesized concha-floor relief displaces. */
  readonly poleAxis: AutoMovieVector3Tuple;
  /** Concave paraboloid concha-floor bowl and polar cap closure parameters. */
  readonly conchaFloor: IHumanAuricleConchaFloorParams;
  /** Optional superior auriculocephalic medial-tuck parameters bounding coronal flare `t3`. */
  readonly superiorTilt?: IHumanAuricleSuperiorTiltParams;
}
