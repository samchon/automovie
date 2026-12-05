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

import { HUMAN_FOOT_BEARING } from "./HUMAN_FOOT_BEARING";
import { HumanFootOutline } from "./HumanFootOutline";
import { prepareHumanFootSockets } from "./prepareHumanFootSockets";

/**
 * Read actual foot sockets and outlines on one displayed body.
 * Parameter body: The unchanged body supplying its sole frames.
 * Returns: The binder of base and socket readers to its unchanged displayed
 * bone map for one evaluation.
 */
export function prepareReadHumanFoot(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IReading {
  const left: ISide = prepareSide(body, "left");
  const right: ISide = prepareSide(body, "right");
  return (bones: IAutoMovieResolvedBones): IReading => ({
    sockets: (
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanFoot.ISocket[] =>
      (side === "left" ? left : right).sockets(bones),
    base: (
      sides: readonly AutoMovieHumanSide[] = ["left", "right"],
      clearance?: GroundClearance,
    ): IAutoMovieVector3[] =>
      sides.flatMap((side: AutoMovieHumanSide): IAutoMovieVector3[] =>
        (side === "left" ? left : right).base(bones, clearance),
      ),
  });
}

/**
 * One foot's sockets and bearing base on displayed bones.
 */
function prepareSide(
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

/**
 * One foot's readers on displayed bones.
 */
interface ISide {
  sockets: (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanFoot.ISocket[];
  base: (
    bones: IAutoMovieResolvedBones,
    clearance?: GroundClearance,
  ) => IAutoMovieVector3[];
}

/**
 * Borrowed geometry readers for one unchanged displayed body evaluation.
 */
interface IReading {
  /**
   * The original bearing base; sides keep their given order and default to
   * both.
   */
  base(
    sides?: readonly AutoMovieHumanSide[],
    clearance?: GroundClearance,
  ): IAutoMovieVector3[];
  /**
   * A side's placed sockets, heel first.
   */
  sockets(
    side: AutoMovieHumanSide,
  ): readonly IAutoMovieMotionHumanFoot.ISocket[];
}

type GroundClearance = (point: IAutoMovieVector3) => number;
