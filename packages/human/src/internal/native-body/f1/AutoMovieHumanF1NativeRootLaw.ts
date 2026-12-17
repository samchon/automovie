import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IAutoMovieHumanF1NativeRoot } from "../f1-contracts/IAutoMovieHumanF1NativeRoot";
import { humanF1NativeRootLawCalibrate } from "../../root-attachment/f1-native-root-law/humanF1NativeRootLawCalibrate";
import { humanF1NativeRootLawPrepare } from "../../root-attachment/f1-native-root-law/humanF1NativeRootLawPrepare";

/** Qualified shared-original root construction; every native entry consumes this same coordinated law. */
export namespace AutoMovieHumanF1NativeRootLaw {
  /** Original source controls and exact existing operator correspondence, prepared once without lofting. */
  export function calibrate(
    input: IAutoMovieHumanF1NativeRoot.IOriginal,
  ): IAutoMovieHumanF1NativeRoot.ICalibration {
    return humanF1NativeRootLawCalibrate(input);
  }

  /** One range-independent path followed by one actual native root-control resolution. */
  export function prepare(
    original: IAutoMovieHumanF1NativeRoot.ICalibration,
    parent: IAutoMovieViewPart,
    scale: readonly [number, number],
  ): IAutoMovieHumanF1NativeRoot.IPrepared {
    return humanF1NativeRootLawPrepare(original, parent, scale);
  }
}
