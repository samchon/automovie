import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { IHumanEyeConstructionParams } from "../head/eye-construction/IHumanEyeConstructionParams";

/**
 * Optional reference context enabling closed-form cranial-wall eye-chamber
 * transport (`computeHumanEyeChamberShift`) inside `extractHumanNativeSkeleton`
 * (#5154).
 *
 * Mirrors `buildHumanF1Native.ts` without constructing conic loft sources so
 * `leftEye`, `rightEye`, and the `head` OC-C2 pivot track `wall.headSkin` edits
 * identically to the full native pipeline.
 */
export interface IHumanNativeSkeletonReference {
  /** Neutral reference native fields matching the reference assembly. */
  readonly zero: IAutoMovieHumanF1NativeLaw.IFields;

  /** Neutral reference assembly supplying reference frames and trunk path. */
  readonly original: Pick<IAutoMovieHumanF1.IAssembly, "frames"> & {
    readonly body: Pick<IAutoMovieHumanF1.IAssembly["body"], "trunk">;
  };

  /**
   * Optional eye-construction parameters for corneal-apex and anterior-chamber
   * landmarks. Defaults to `HUMAN_F1_EYE_PARAMS` when omitted.
   */
  readonly eyeParams?: IHumanEyeConstructionParams;

  /**
   * Optional trunk caliper site stations in millimetres (defaults to
   * `HUMAN_F1_NATIVE_CALIBRATION_WALL`).
   */
  readonly wallSites?: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["wall"],
    number,
  ])[];

  /**
   * Optional custom trunk family reposer for synthetic assemblies whose family
   * paths are not registered in the default placing table.
   */
  readonly reposeTrunk?: (
    prior: IAutoMovieHumanConicLoft.IFamily,
    frames: IAutoMovieHumanF1Placement.IFrames,
    fields: IAutoMovieHumanF1NativeLaw.IFields,
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ) => IAutoMovieHumanConicLoft.IFamily;
}
