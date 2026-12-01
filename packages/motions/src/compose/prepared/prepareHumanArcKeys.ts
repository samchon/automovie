import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArc } from "./IHumanArc";
import type { IHumanPathKey } from "./IHumanPathKey";
import { prepareHumanPathKeys } from "./prepareHumanPathKeys";

/*
 * The keys of an arc between two goals, its goal turned about the axis on
 * minimum-jerk progress (Flash and Hogan 1985) and keyed as closely as the
 * evaluator's curves need to stay on it.
 */
export function prepareHumanArcKeys({
  goal,
  centre,
  axis,
  degrees,
  start,
  end,
}: IHumanArc): IHumanPathKey[] {
  const about: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.position,
    centre,
  );
  return prepareHumanPathKeys(
    (t: number): IAutoMovieRigidTransform => {
      const turn: IAutoMovieQuaternion = about(
        degrees *
          AutoMovieEngineMotionSampling.minimumJerkShare(
            (t - start) / (end - start),
          ),
      );
      return {
        position: AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineQuaternion.rotateVector(turn, arm),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, goal.rotation),
      };
    },
    start,
    end,
  );
}
