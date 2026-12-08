import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootToeSources,
  IAutoMovieHumanLegWalk,
  IAutoMovieHumanToePart,
} from "@automovie/interface";

import { humanFootInterimPrepare } from "./humanFootInterimPrepare";

/**
 * The toes' walks, the hallux first.
 *
 * @param name The side.
 * @param d The foot's dimensions, calibration mm.
 * @param ankle The ankle centre.
 * @param measures The person's measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @returns Each toe's walk.
 */
export function humanFootInterimToes(
  name: "left" | "right",
  d: IAutoMovieHumanFootFrame.IDimensions,
  ankle: AutoMovieVector3Tuple,
  leg: IAutoMovieHumanLegWalk.IDefinition,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): IAutoMovieHumanToePart.IInput[] {
  return humanFootInterimPrepare(name, d, ankle, leg, measures, scale).toes.map(
    (
      toe: IAutoMovieHumanFootToeSources.ICandidate,
    ): IAutoMovieHumanToePart.IInput => toe.part,
  );
}
