import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IHumanChangeKey } from "./IHumanChangeKey";
import { prepareHumanRootTrack } from "./prepareHumanRootTrack";

/*
 * A change's moves and turns of the root, where any key has one past the film's
 * refinement.
 */
export function prepareHumanRootChange(
  keys: readonly IHumanChangeKey[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const moves: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[] = keys.map(
    (key: IHumanChangeKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
      type: key.type,
      time: key.time,
      value: AutoMovieEngineVector3.subtract(
        key.changed.root,
        key.beneath.root,
      ),
    }),
  );
  const turns: readonly AutoMovieEngineMotionKeyCurve.IRotationKey[] = keys.map(
    (key: IHumanChangeKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
      type: key.type,
      time: key.time,
      value: AutoMovieEngineQuaternion.multiply(
        humanPostureHeading(key.changed),
        AutoMovieEngineQuaternion.inverse(humanPostureHeading(key.beneath)),
      ),
    }),
  );
  return moves.some(
    (key: AutoMovieEngineMotionKeyCurve.IVectorKey): boolean =>
      AutoMovieEngineVector3.length(key.value) >
      AutoMovieEngineFilmTolerance.REFINEMENT,
  ) ||
    turns.some(
      (key: AutoMovieEngineMotionKeyCurve.IRotationKey): boolean =>
        (AutoMovieEngineQuaternion.angle(
          AutoMovieEngineQuaternion.identity(),
          key.value,
        ) *
          180) /
          Math.PI >
        AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
    )
    ? [
        prepareHumanRootTrack({
          from: start,
          to: end,
          blend: "add",
          position: moves,
          rotation: turns,
        }),
      ]
    : [];
}
