import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";
import type { IHumanBalanceReadingReading } from "./IHumanBalanceReadingReading";
import { humanBalanceReadingProjected } from "./humanBalanceReadingProjected";
import { prepareHumanBalanceReadingHeading } from "./prepareHumanBalanceReadingHeading";
import { prepareHumanBalanceReadingPlacement } from "./prepareHumanBalanceReadingPlacement";
import { prepareSupportOffset } from "../law/human-physics/prepareSupportOffset";
import type { SupportOffset as HumanPhysicsSupportOffset } from "../law/human-physics/SupportOffset";

/**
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
  const heading: ReturnType<typeof prepareHumanBalanceReadingHeading> =
    prepareHumanBalanceReadingHeading();
  const supportOffset: ReturnType<typeof prepareSupportOffset> =
    prepareSupportOffset();
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IHumanBalanceReadingReading => {
    const placed: IHumanBalanceReadingPlaced = placement(posture);
    const forward: IAutoMovieVector3 = heading(posture.yaw);
    const margin: number =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
        placed.base,
      )(placed.centre);
    const candidate: HumanPhysicsSupportOffset =
      propose && margin < 0
        ? supportOffset({ centre: placed.centre, points: placed.base }, forward)
        : null;
    return {
      offset: humanBalanceReadingProjected(placed, forward),
      margin,
      ...(candidate === null ? {} : { candidate: -candidate }),

      // A heel bears within the bearing height of the lowest sole socket.
      flat:
        bearing(placed.feet.sockets("left")) &&
        bearing(placed.feet.sockets("right")),
    };
  };
}

/**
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
