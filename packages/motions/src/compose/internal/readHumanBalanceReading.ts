import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HumanPhysics } from "../../law/internal/HumanPhysics";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import type { IHumanBalanceReadingReading } from "./IHumanBalanceReadingReading";
import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";
import { prepareHumanBalanceReadingPlacement } from "./humanBalanceReadingPlacement";
import { humanBalanceReadingProjected } from "./humanBalanceReadingProjected";
import { humanBalanceReadingHeading } from "./humanBalanceReadingHeading";

/*
 * A posture's balance, read on one solve of it.
 * Parameter body: The body.
 * Parameter frames: The prepared bone frames, when the caller reads a fixed
 * demand; every bone otherwise.
 * Parameter mass: The prepared mass model, when the caller holds one; the body's
 * own otherwise.
 * Parameter propose: Whether to propose the rigid backward translation to the
 * closest reachable boundary of a centre outside the base.
 * Returns: A posture's offset, margin and heel bearing, metres.
 */
export function prepareHumanBalanceReading(
  body: IAutoMovieMotionHumanBody,
  frames?: IHumanPoseBones,
  mass?: AutoMovieEngineKinematics.IPreparedMassModel,
  propose: boolean = false,
): (posture: IAutoMovieMotionHumanPosture) => IHumanBalanceReadingReading {
  const placement: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(
    body,
    frames,
    mass,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IHumanBalanceReadingReading => {
    const placed: IHumanBalanceReadingPlaced = placement(posture);
    const margin: number =
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMargin(
        placed.centre,
        placed.base,
      );
    const candidate: HumanPhysics.SupportOffset =
      propose && margin < 0
        ? HumanPhysics.supportOffset(
            { centre: placed.centre, points: placed.base },
            humanBalanceReadingHeading(posture.yaw),
          )
        : null;
    return {
      offset: humanBalanceReadingProjected(placed, posture.yaw),
      margin,
      ...(candidate === null ? {} : { candidate: -candidate }),

      // A heel bears within the bearing height of the lowest sole socket.
      flat:
        bearing(placed.feet.sockets("left")) &&
        bearing(placed.feet.sockets("right")),
    };
  };
}

/*
 * Whether a foot's heel socket bears beside its other sole sockets.
 */
function bearing(
  sockets: readonly IAutoMovieMotionHumanFoot.ISocket[],
): boolean {
  return (
    sockets[0]!.point.y <=
    Math.min(sockets[1]!.point.y, sockets[2]!.point.y) + HUMAN_FOOT_BEARING
  );
}
