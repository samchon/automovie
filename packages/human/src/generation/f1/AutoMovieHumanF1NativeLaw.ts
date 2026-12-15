import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanF1NativeLawApply } from "../../internal/native-body/f1-native-law/humanF1NativeLawApply";
import { humanF1NativeLawPrepare } from "../../internal/native-body/f1-native-law/humanF1NativeLawPrepare";
import { humanF1NativeLawTapeFamilies } from "../../internal/native-body/f1-native-law/humanF1NativeLawTapeFamilies";

/** Public qualified F1 field/calibration/native-source entries, sharing one original invocation. */
export namespace AutoMovieHumanF1NativeLaw {
  /**
   * Resolve the actual F1 calibration once for this original assembly/source-bank lifetime.
   */
  export function prepare(
    original: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IAutoMovieHumanF1NativeLaw.IPrepared {
    return humanF1NativeLawPrepare(original, originals);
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
