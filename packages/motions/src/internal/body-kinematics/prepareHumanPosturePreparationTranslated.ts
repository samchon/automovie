import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPosturePreparationPlaced } from "../jump/IHumanPosturePreparationPlaced";
import type { IHumanPosturePreparationPrepared } from "../posture-curves/IHumanPosturePreparationPrepared";
import { prepareHumanPosturePreparationPlacedAt } from "./prepareHumanPosturePreparationPlacedAt";
import { prepareHumanPostureRawTranslated } from "./prepareHumanPostureRawTranslated";

/**
 * Translate the raw root and world demands by one world-metre displacement.
 * Attached goals and external colliders keep their own frames.
 */
export function prepareHumanPosturePreparationTranslated(
  prepared: IHumanPosturePreparationPrepared,
): (root: IAutoMovieVector3) => IHumanPosturePreparationPlaced {
  const placed = prepareHumanPosturePreparationPlacedAt(prepared.source);
  const translated = prepareHumanPostureRawTranslated(prepared.source.raw);
  return (root: IAutoMovieVector3): IHumanPosturePreparationPlaced =>
    placed(translated(root));
}
