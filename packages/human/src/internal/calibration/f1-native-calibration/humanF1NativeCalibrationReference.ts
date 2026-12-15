import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieViewPart,
} from "@automovie/interface";

import "../../../generation/f1/AutoMovieHumanF1NativeSites";
import { humanF1NativeCalibrationReadReference } from "./humanF1NativeCalibrationReadReference";

/**
 * F1's qualified input calibration from the accepted generating controls.
 */
export function humanF1NativeCalibrationReference(
  figure: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1NativeLaw.IFields {
  return humanF1NativeCalibrationReadReference(figure, originals).fields;
}
