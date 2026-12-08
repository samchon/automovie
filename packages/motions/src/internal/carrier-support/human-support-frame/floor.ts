import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanSeated,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../../foot-support/prepareHumanFootSockets";

/**
 * The height of the floor the planted entry feet touch.
 *
 * It reads their displayed sole sockets. A foot on a footrest of the seat sat
 * on is not on a floor; with no foot on one the ground is the default.
 *
 * @param body The body.
 * @param entry The displayed entry.
 * @returns World metres.
 */
export function floor(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanEntryState,
): number {
  // A foot on a footrest of the seat sat on stands on the seat, not on a
  // floor: a bar stool's rail or a scooter's deck is part of what is sat
  // on, and the seat's height is still measured from the floor under it.
  // Read as a floor, the rail made a bar stool a seat of chair height, and
  // getting up from it stood the body on the rail (measured: the hips
  // 0.34 m above the quiet stance's after getting off).
  const rests: IAutoMovieMotionHumanSeated.ISeat["footrests"] =
    entry.base.kind === "seated" ? entry.base.seat?.footrests : undefined;
  const planted: AutoMovieHumanSide[] = [];
  if (entry.feet.left.planted && rests?.left === undefined)
    planted.push("left");
  if (entry.feet.right.planted && rests?.right === undefined)
    planted.push("right");
  if (planted.length === 0) return 0;
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    entry.pose,
  );
  return Math.min(
    ...planted.flatMap((side: AutoMovieHumanSide): number[] =>
      prepareHumanFootSockets(body, side)(bones).map(
        (socket: IAutoMovieMotionHumanFoot.ISocket): number => socket.point.y,
      ),
    ),
  );
}
