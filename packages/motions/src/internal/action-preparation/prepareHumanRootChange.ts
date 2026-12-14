import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";

/**
 * A change's moves and turns of the root, where any key has one past the film's
 * refinement.
 */
export function prepareHumanRootChange(
  keys: readonly IHumanChangeKey[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const moves: readonly AutoMovieCoreMotionKeyCurve.IVectorKey[] = keys.map(
    (key: IHumanChangeKey): AutoMovieCoreMotionKeyCurve.IVectorKey => ({
      type: key.type,
      time: key.time,
      value: AutoMovieCoreVector3.subtract(
        key.changed.root,
        key.beneath.root,
      ),
    }),
  );
  const turns: readonly AutoMovieCoreMotionKeyCurve.IRotationKey[] = keys.map(
    (key: IHumanChangeKey): AutoMovieCoreMotionKeyCurve.IRotationKey => ({
      type: key.type,
      time: key.time,
      value: AutoMovieCoreQuaternion.multiply(
        humanPostureHeading(key.changed),
        AutoMovieCoreQuaternion.inverse(humanPostureHeading(key.beneath)),
      ),
    }),
  );
  return moves.some(
    (key: AutoMovieCoreMotionKeyCurve.IVectorKey): boolean =>
      AutoMovieCoreVector3.length(key.value) >
      AutoMovieCoreFilmTolerance.REFINEMENT,
  ) ||
    turns.some(
      (key: AutoMovieCoreMotionKeyCurve.IRotationKey): boolean =>
        (AutoMovieCoreQuaternion.angle(
          AutoMovieCoreQuaternion.identity(),
          key.value,
        ) *
          180) /
          Math.PI >
        AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
    )
    ? [
        prepareHumanRootTrack({
          start,
          end,
          blend: "add",
          position: moves,
          rotation: turns,
        }),
      ]
    : [];
}
