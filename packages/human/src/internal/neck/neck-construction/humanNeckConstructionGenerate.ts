import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  IAutoMovieHumanNeckConstruction,
  IAutoMovieHumanNeckSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNeckConstructionDefine } from "./humanNeckConstructionDefine";

/**
 * Evaluate the mass's neck interval for the remaining old trunk.
 *
 * @param mass The exact canonical shoulder-fullness mass composed for the
 *   production head.
 * @param placement Existing internal overlap mean, named C7 height and phase
 *   resolution; its harmonic rows do not supply this skin.
 * @returns Original interval and complete engine result. A changed interval
 *   is not claimed identical to the old nonplanar harmonic chain or to the
 *   whole mass's final coefficient interpolation between sections.
 */
export function humanNeckConstructionGenerate(
  mass: IAutoMovieViewPart,
  placement: IAutoMovieHumanNeckSource.IOutput,
): IAutoMovieHumanNeckConstruction.IOutput {
  const part: IAutoMovieViewPart = humanNeckConstructionDefine(mass, placement);
  return { part, loft: AutoMovieGeometryViewLoft.create(part) };
}
