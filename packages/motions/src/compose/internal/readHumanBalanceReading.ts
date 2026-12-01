import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanPhysics } from "../../law/internal/HumanPhysics";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import type { IHumanBalanceReadingReading } from "./IHumanBalanceReadingReading";
import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";
import { humanBalanceReadingPlacement } from "./humanBalanceReadingPlacement";
import { humanBalanceReadingProjected } from "./humanBalanceReadingProjected";
import { humanBalanceReadingHeading } from "./humanBalanceReadingHeading";

/*
 * A posture's balance, read on one solve of it.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter resolution: The synchronous evaluation's FK reader.
 * Parameter projection: The body's ROM projection of the solve.
 * Parameter frames: The prepared bone frames, when the caller reads a fixed
 * demand; every bone otherwise.
 * Parameter mass: The prepared mass model, when the caller holds one; the body's
 * own otherwise.
 * Parameter propose: Whether to propose the rigid backward translation to the
 * closest reachable boundary of a centre outside the base.
 * Returns: The offset, margin and heel bearing, metres.
 */
export function readHumanBalanceReading(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  resolution: IAutoMoviePoseResolution.Getter,
  projection: IAutoMovieMotionHumanPosture.Projection,
  frames?: IHumanPoseBones,
  mass?: () => AutoMovieEngineKinematics.IPreparedMassModel,
  propose: boolean = false,
): IHumanBalanceReadingReading {
  const placed: IHumanBalanceReadingPlaced = humanBalanceReadingPlacement(
    body,
    posture,
    resolution,
    projection,
    frames,
    mass,
  );
  const margin: number = AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMargin(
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
    flat: (["left", "right"] as const).every(
      (side: AutoMovieHumanSide): boolean => {
        const sockets: readonly IAutoMovieMotionHumanFoot.ISocket[] =
          placed.feet.sockets(side);
        return (
          sockets[0]!.point.y <=
          Math.min(sockets[1]!.point.y, sockets[2]!.point.y) +
            HUMAN_FOOT_BEARING
        );
      },
    ),
  };
}
