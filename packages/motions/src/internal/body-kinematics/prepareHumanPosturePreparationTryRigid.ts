import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPosturePreparationPlaced } from "../jump/IHumanPosturePreparationPlaced";
import type { IHumanPosturePreparationPrepared } from "../posture-curves/IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationSource } from "./IHumanPosturePreparationSource";
import { prepareHumanPosturePreparationPlacedAt } from "./prepareHumanPosturePreparationPlacedAt";
import { prepareHumanPostureRawTranslated } from "./prepareHumanPostureRawTranslated";

/**
 * Construct the same rigid shape, declining a source that is not placeable or
 * has limb goals.
 */
export function prepareHumanPosturePreparationTryRigid(
  prepared: IHumanPosturePreparationPrepared,
): (
  root: IAutoMovieVector3,
  yaw: number,
  pitch: number,
  roll: number,
) => IHumanPosturePreparationPlaced | undefined {
  const source: IHumanPosturePreparationSource = prepared.source;
  if (!source.placeable || Object.keys(source.raw.limbs).length !== 0)
    return (): undefined => undefined;
  const translated = prepareHumanPostureRawTranslated(source.raw);
  const placed = prepareHumanPosturePreparationPlacedAt(source);
  return (
    root: IAutoMovieVector3,
    yaw: number,
    pitch: number,
    roll: number,
  ): IHumanPosturePreparationPlaced =>
    placed({ ...translated(root), yaw, pitch, roll });
}
