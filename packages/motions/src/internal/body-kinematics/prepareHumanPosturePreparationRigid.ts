import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanPosturePreparationPlaced } from "../jump/IHumanPosturePreparationPlaced";
import type { IHumanPosturePreparationPrepared } from "../posture-curves/IHumanPosturePreparationPrepared";
import { prepareHumanPosturePreparationTryRigid } from "./prepareHumanPosturePreparationTryRigid";

/**
 * Construct a fresh rigid placement of a prepared joint-only shape.
 */
export function prepareHumanPosturePreparationRigid(
  prepared: IHumanPosturePreparationPrepared,
): (
  root: IAutoMovieVector3,
  yaw: number,
  pitch: number,
  roll: number,
) => IHumanPosturePreparationPlaced {
  const rigid = prepareHumanPosturePreparationTryRigid(prepared);
  return (
    root: IAutoMovieVector3,
    yaw: number,
    pitch: number,
    roll: number,
  ): IHumanPosturePreparationPlaced => {
    const placed: IHumanPosturePreparationPlaced | undefined = rigid(
      root,
      yaw,
      pitch,
      roll,
    );
    if (placed === undefined)
      throw new Error(
        "Rigid posture placement requires a placeable joint-only source",
      );
    return placed;
  };
}
