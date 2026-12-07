import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieViewPart,
} from "@automovie/interface";

import "../../../generation/AutoMovieHumanF1NativeSites";
import { humanF1NativeCalibrationReadReference } from "./humanF1NativeCalibrationReadReference";

/**
 * F1's qualified input calibration from the accepted generating controls.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Current complete conic calipers are read at the site owner's stations, each by its published definition; supplied synthetic support separation is read from the resolved femur/pelvis frames, without a clinical regression.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One calibration supplies the same field records used by the forward law and its diagnostic perturbations.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts These are P calibration fields and are explicitly not a reference observation, survey target or verified HJC measurement.
 * @evidence contracts/development/common.md#meaningful-documentation Names the site owner and held skeletal inputs of IFields.
 * @evidence contracts/development/implementation.md#efficient-algorithms Bounded named-site reads prepare the actual current scalar prior and control calipers; no loft or skin is built.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Callers retain one calibration with their original-control invocation.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Owns only the bounded scalar field records returned to its caller.
 */
export function humanF1NativeCalibrationReference(
  figure: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1NativeLaw.IFields {
  return humanF1NativeCalibrationReadReference(figure, originals).fields;
}
