import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISite as IHumanArmTrajectoryModelSite } from "./human-arm-trajectory-model/ISite";

/*
 * A planned arm's site that rides another arm of the same plan
 * (`HumanArmTrajectoryModel.ISite.on`), read off where the base and the lead arm's
 * own site put it: a grip on an object both hands hold, in the lead hand's
 * frame, or a touch on a segment of the other arm, in that segment's frame.
 */

/**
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
  lead: IHumanArmTrajectoryModelSite,
  own: IHumanArmTrajectoryModelSite,
): Omit<NonNullable<IHumanArmTrajectoryModelSite["on"]>, "arm"> {
  const turn: IAutoMovieQuaternion = lead.rotation!;
  const inverse: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.inverse(turn);
  const wrist: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    lead.point,
    AutoMovieCoreQuaternion.rotateVector(turn, lead.contact),
  );
  return {
    owner: "hand",
    point: AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(own.point, wrist),
    ),
    ...(own.rotation === undefined
      ? {}
      : {
          rotation: AutoMovieCoreQuaternion.multiply(inverse, own.rotation),
        }),
  };
}
