import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { IHumanEyeConstructionParams } from "../head/eye-construction/IHumanEyeConstructionParams";
import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";
import type { IHumanNativeModeACalibration } from "./IHumanNativeModeACalibration";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";

/**
 * Configuration for preparing a closed-form native fields to Mode-A and
 * skeleton adapter (#5154).
 */
export interface IHumanNativeModeAConfig {
  /**
   * Neutral reference assembly supplying family paths, neutral segment frames,
   * and digit definitions.
   */
  readonly original: Pick<
    IAutoMovieHumanF1.IAssembly,
    "frames" | "body" | "digits"
  >;

  /** Neutral reference native fields matching the baked master topology. */
  readonly zero: IAutoMovieHumanF1NativeLaw.IFields;

  /**
   * Optional subset of surface owner names to serve (for example the master
   * mesh's `owners` list). When omitted, every wall, limb, hand, and digit
   * owner (and its `.mirror` twin) in `original` is served.
   */
  readonly servedOwners?: readonly string[];

  /**
   * Optional observed millimetre station domains by owner name. When omitted
   * for an owner, `master.stationDomains` is checked first and geometric
   * axis-projection recovery runs via the family's analytic `searchDomain`.
   */
  readonly domains?: ReadonlyMap<string, IHumanModeAStationDomain>;

  /**
   * Optional relief-window exclusions by owner name. Omitted by default so
   * wall scaling carries head, face, and chest regions continuously during
   * interactive drags.
   */
  readonly exclusions?: ReadonlyMap<
    string,
    readonly Pick<IAutoMovieLoftRelief, "stations" | "phases">[]
  >;

  /**
   * Optional eye-construction parameters for wall-coupled orbital chamber
   * transport (`computeHumanEyeChamberShift`). Defaults to `HUMAN_F1_EYE_PARAMS`.
   */
  readonly eyeParams?: IHumanEyeConstructionParams;

  /**
   * Optional calibration site overrides for specimen-agnostic / synthetic
   * bodies. Defaults to the standard native calibration sites.
   */
  readonly calibration?: IHumanNativeModeACalibration;

  /**
   * Optional skeleton-chain extractor overriding the default F1 chain builder
   * for synthetic assemblies.
   */
  readonly extractSkeleton?: (
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ) => IHumanNativeSkeletonRest;

  /**
   * Optional family reposer overriding the default F1 placing table for
   * synthetic assemblies.
   */
  readonly reposeFamily?: (
    prior: IAutoMovieHumanConicLoft.IFamily,
    frames: IAutoMovieHumanF1Placement.IFrames,
    fields: IAutoMovieHumanF1NativeLaw.IFields,
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ) => IAutoMovieHumanConicLoft.IFamily;
}
