import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";

/*
 * A planned arm's site that rides another arm of the same plan
 * (`HumanArmTrajectoryModel.ISite.on`), read off where the base and the lead arm's
 * own site put it: a grip on an object both hands hold, in the lead hand's
 * frame, or a touch on a segment of the other arm, in that segment's frame.
 */

/*
 * A grip on an object both hands hold, in the lead hand's frame as the lead's
 * site puts it: the grip's point and the hand's rotation relative to the lead
 * hand at its own site, and no surface normal, so the contact is held to the
 * point on every axis (a closed chain, the second hand's pose the object's
 * times its grasp offset).
 * Parameter lead: The lead hand's site, with its rotation.
 * Parameter own: The gripping hand's site.
 * Returns: The ride, without the lead arm's index.
 */
export function humanArmRideGripped(
  lead: HumanArmTrajectoryModel.ISite,
  own: HumanArmTrajectoryModel.ISite,
): Omit<NonNullable<HumanArmTrajectoryModel.ISite["on"]>, "arm"> {
  const turn: IAutoMovieQuaternion = lead.rotation!;
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(turn);
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    lead.point,
    AutoMovieEngineQuaternion.rotateVector(turn, lead.contact),
  );
  return {
    owner: "hand",
    point: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(own.point, wrist),
    ),
    ...(own.rotation === undefined
      ? {}
      : {
          rotation: AutoMovieEngineQuaternion.multiply(inverse, own.rotation),
        }),
  };
}
