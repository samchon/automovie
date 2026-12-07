import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { GroundClearance } from "./GroundClearance";
import { HUMAN_FOOT_BEARING } from "./HUMAN_FOOT_BEARING";
import { HumanFootOutline } from "./HumanFootOutline";
import type { ISide } from "./ISide";
import { prepareHumanFootSockets } from "./prepareHumanFootSockets";

/**
 * One foot's sockets and bearing base on displayed bones.
 */
export function prepareSide(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): ISide {
  const sockets = prepareHumanFootSockets(body, side);
  const frames = HumanFootOutline(body, side).map(
    (frame: IAutoMovieHumanoidSurfaces.IFrame) => ({
      point: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        frame,
      ),
      index: AutoMovieEngineBoneIndex[frame.bone],
    }),
  );
  return {
    sockets,
    base: (
      bones: IAutoMovieResolvedBones,
      clearance?: GroundClearance,
    ): IAutoMovieVector3[] => {
      const points: IAutoMovieVector3[] = frames.length
        ? frames.map(
            ({ point, index }): IAutoMovieVector3 => point(bones[index]!),
          )
        : sockets(bones).map(
            (socket: IAutoMovieMotionHumanFoot.ISocket): IAutoMovieVector3 =>
              socket.point,
          );
      let low: number = Infinity;
      if (clearance !== undefined) {
        const heights: number[] = points.map(clearance);
        for (const height of heights) low = Math.min(low, height);
        return points.filter(
          (_, index: number): boolean => heights[index]! <= low + HUMAN_FOOT_BEARING,
        );
      }
      for (const point of points) low = Math.min(low, point.y);
      return points.filter(
        (point: IAutoMovieVector3): boolean =>
          point.y <= low + HUMAN_FOOT_BEARING,
      );
    },
  };
}
