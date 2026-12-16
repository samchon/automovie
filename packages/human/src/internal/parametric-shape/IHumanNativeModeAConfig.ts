import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentFrame,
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
  readonly original: {
    readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
    readonly body: Readonly<Record<"trunk" | "arm" | "hand" | "leg", IAutoMovieHumanConicLoft.IFamily>>;
    readonly digits: readonly {
      readonly family: IAutoMovieHumanConicLoft.IFamily;
      readonly limb: "arm" | "leg";
    }[];
  };

  /** Neutral reference native fields matching the baked master topology. */
  readonly zero: IAutoMovieHumanNativeFields;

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
   * Eye-construction parameters for wall-coupled orbital chamber
   * transport (`computeHumanEyeChamberShift`).
   */
  readonly eyeParams: IHumanEyeConstructionParams;

  /**
   * Override individual sites from the selected provider.
   */
  readonly calibration?: IHumanNativeModeACalibration;

  /**
   * Override the provider's skeleton extraction for this master.
   */
  readonly extractSkeleton?: (
    fields: IAutoMovieHumanNativeFields,
  ) => IHumanNativeSkeletonRest;

  /**
   * Override the provider's family placement for this master.
   */
  readonly reposeFamily?: (
    prior: IAutoMovieHumanConicLoft.IFamily,
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    fields: IAutoMovieHumanNativeFields,
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ) => IAutoMovieHumanConicLoft.IFamily;
}
