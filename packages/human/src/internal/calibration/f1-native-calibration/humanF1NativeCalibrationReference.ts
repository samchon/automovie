import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IAutoMovieHumanF1 } from "../../native-body/f1-contracts/IAutoMovieHumanF1";
import type {
  IAutoMovieHumanF1NativeLaw,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeLaw";
import "../../native-body/f1/AutoMovieHumanF1NativeSites";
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
