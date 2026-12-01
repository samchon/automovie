import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanArc } from "./IHumanArc";
import type { IHumanPathKey } from "./IHumanPathKey";
import { prepareHumanPathKeys } from "./prepareHumanPathKeys";

/*
 * The keys of an arc between two goals, its goal turned about the axis on
 * minimum-jerk progress (Flash and Hogan 1985) and keyed as closely as the
 * evaluator's curves need to stay on it.
 */
export function prepareHumanArcKeys(arc: IHumanArc): IHumanPathKey[] {
  return prepareHumanPathKeys(
    (seconds: number): IAutoMovieRigidTransform => {
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
        arc.axis,
        arc.degrees *
          AutoMovieEngineMotionSampling.minimumJerkShare(
            (seconds - arc.from) / (arc.to - arc.from),
          ),
      );
      return {
        position: AutoMovieEngineVector3.add(
          arc.centre,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(arc.goal.position, arc.centre),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(turn, arc.goal.rotation),
      };
    },
    arc.from,
    arc.to,
  );
}
