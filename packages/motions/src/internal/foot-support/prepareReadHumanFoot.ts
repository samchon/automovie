import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { GroundClearance } from "./GroundClearance";
import type { IReading } from "./IReading";
import type { ISide } from "./ISide";
import { prepareSide } from "./prepareSide";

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
