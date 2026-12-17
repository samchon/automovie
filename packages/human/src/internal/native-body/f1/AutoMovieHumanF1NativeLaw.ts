import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IHumanEyeConstructionParams } from "../../head/eye-construction/IHumanEyeConstructionParams";
import type { IHumanBreastProjectionParams } from "../../trunk-connections/breast-projection/IHumanBreastProjectionParams";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import { humanF1NativeLawApply } from "../f1-native-law/humanF1NativeLawApply";
import { humanF1NativeLawPrepare } from "../f1-native-law/humanF1NativeLawPrepare";
import { humanF1NativeLawTapeFamilies } from "../f1-native-law/humanF1NativeLawTapeFamilies";
import type { IHumanNativeBuildParams } from "../native-scaling/IHumanNativeBuildParams";
import type { IHumanNostrilAdvanceParams } from "../nostril-advance/IHumanNostrilAdvanceParams";

/** Public qualified F1 field/calibration/native-source entries, sharing one original invocation. */
export namespace AutoMovieHumanF1NativeLaw {
  /**
   * Resolve the original calibration once. Both scopes use the same supplied
   * construction parameters, with omitted inputs taken from the F1 preset.
   */
  export function prepare(
    original: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
    eyeParams?: IHumanEyeConstructionParams,
    nostrilAdvance?: IHumanNostrilAdvanceParams,
    projectionParams?: IHumanBreastProjectionParams,
    preset?: IHumanNativeBuildParams,
  ): IAutoMovieHumanF1NativeLaw.IPrepared {
    return humanF1NativeLawPrepare(
      original,
      originals,
      eyeParams,
      nostrilAdvance,
      projectionParams,
      preset,
    );
  }

  /**
   * Generate all active native sources and coupled root controls from one resolved anatomy invocation.
   */
  export function apply(
    fields: IAutoMovieHumanF1NativeLaw.IFields,
    original: IAutoMovieHumanF1.IAssembly,
    bone: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IAutoMovieHumanF1.IAssembly {
    return humanF1NativeLawApply(fields, original, bone, originals);
  }

  /**
   * Generate only the actual trunk/breast definitions needed by the shared tape solve.
   */
  export function tapeFamilies(
    fields: IAutoMovieHumanF1NativeLaw.ITapeFields,
    original: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IAutoMovieHumanF1NativeLaw.ITapeFamilies {
    return humanF1NativeLawTapeFamilies(fields, original, originals);
  }
}
