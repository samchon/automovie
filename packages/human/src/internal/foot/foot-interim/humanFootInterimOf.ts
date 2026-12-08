import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootPart,
  IAutoMovieHumanLegWalk,
} from "@automovie/interface";

import { humanFootInterimPrepare } from "./humanFootInterimPrepare";

/**
 * The foot part's input.
 *
 * @param name The side.
 * @param d The foot's dimensions, calibration mm.
 * @param ankle The ankle centre.
 * @param measures The person's measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @returns The foot part's input.
 */
export function humanFootInterimOf(
  name: "left" | "right",
  d: IAutoMovieHumanFootFrame.IDimensions,
  ankle: AutoMovieVector3Tuple,
  leg: IAutoMovieHumanLegWalk.IDefinition,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): IAutoMovieHumanFootPart.IInput {
  return humanFootInterimPrepare(name, d, ankle, leg, measures, scale).foot;
}
