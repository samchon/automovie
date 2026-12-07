import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import {
  prepareHumanArmClearanceRoom,
} from "../../arm-clearance/HumanArmClearance";
import {
  prepareResolveHumanPosture,
} from "../../body-kinematics/prepareResolveHumanPosture";
import type { IArms } from "./IArms";
import type { Rooms } from "./Rooms";
import { armsOf } from "./armsOf";

/**
 * The room each arm of a posture lacks, degrees.
 */
export function prepareRooms(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => Rooms {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const leftRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
    prepareHumanArmClearanceRoom(body, "left");
  const rightRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
    prepareHumanArmClearanceRoom(body, "right");
  return (posture: IAutoMovieMotionHumanPosture): Rooms => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const { left, right }: IArms = armsOf(pose);
    return {
      left: leftRoom(pose, left),
      right: rightRoom(pose, right),
    };
  };
}
