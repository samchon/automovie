import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentFrame,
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
  readonly zero: IAutoMovieHumanNativeFields;

  /** Neutral reference assembly supplying reference frames and trunk path. */
  readonly original: {
    readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
    readonly body: { readonly trunk: IAutoMovieHumanConicLoft.IFamily };
  };

  /**
   * Optional eye-construction parameters for corneal-apex and anterior-chamber
   * landmarks.
   */
  readonly eyeParams: IHumanEyeConstructionParams;

  /**
   * Override the provider's trunk caliper stations in millimetres.
   */
  readonly wallSites?: readonly (readonly [
    keyof IAutoMovieHumanNativeFields["wall"],
    number,
  ])[];

  /**
   * Optional custom trunk family reposer for synthetic assemblies whose family
   * paths are not registered in the default placing table.
   */
  readonly reposeTrunk?: (
    prior: IAutoMovieHumanConicLoft.IFamily,
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    fields: IAutoMovieHumanNativeFields,
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ) => IAutoMovieHumanConicLoft.IFamily;
}
