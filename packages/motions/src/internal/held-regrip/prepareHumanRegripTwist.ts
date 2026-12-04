import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanRegripLine } from "./IHumanRegripLine";
import { humanRegripStill } from "../../compose/internal/humanRegripStill";
import { prepareHumanRegripLine } from "./prepareHumanRegripLine";
import { prepareHumanRegripShape } from "./prepareHumanRegripShape";

/*
 * A twist's arm goal at a progress: the hand turned rigidly about the axis
 * line of the prop's site `axis` (its +X), right-handed, by `angle` degrees
 * times the minimum-jerk progress. The axis point is the goal's contact, so
 * where the wrist cannot meet the rotation the axis stays put and the
 * rotation gives way.
 *
 * Throws an `affordance` refusal on `move.axis` for a site the prop lacks.
 */
export function prepareHumanRegripTwist(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: string,
  axis: string,
  angle: number,
): (ratio: number) => IAutoMovieHumanLimbGoal {
  const { hand, goal } = humanRegripStill(context, side);
  const read: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const frame: IAutoMovieRigidTransform = read.frame(context.offset);
  const found: IHumanRegripLine = prepareHumanRegripLine(read.prop, axis)(
    frame,
  );
  // The goal turns about a world line: the preceding grasp's elbow choice
  // and joint reference would compete with the rotation that keeps it.
  const {
    reference: _reference,
    elbow: _elbow,
    on: _on,
    clearanceOn: _clearanceOn,
    ...twisting
  }: IAutoMovieHumanLimbGoal = goal;
  const contact: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(hand.rotation),
    AutoMovieEngineVector3.subtract(found.pivot, hand.position),
  );
  const orbit: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    hand.position,
    found.pivot,
  );
  const turning: (angleDeg: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    found.direction,
  );
  const shape: (ratio: number) => number = prepareHumanRegripShape();
  return (ratio: number): IAutoMovieHumanLimbGoal => {
    const turn: IAutoMovieQuaternion = turning(angle * shape(ratio));
    return {
      ...twisting,
      contact,
      point: AutoMovieEngineVector3.add(
        found.pivot,
        AutoMovieEngineQuaternion.rotateVector(turn, orbit),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(turn, hand.rotation),
      ),
    };
  };
}
