import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";

/** The lowest sole socket of a foot, world metres. */
export function prepareHumanSignatureSole(
  reader: IAutoMovieMotionHumanSignature.IReader,
  side: AutoMovieHumanSide,
): (t: number) => IAutoMovieVector3 {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(
    reader,
  );
  const sockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(reader.body, side);
  return (t: number): IAutoMovieVector3 =>
    sockets(bones(t))
      .map((s: IAutoMovieMotionHumanFoot.ISocket): IAutoMovieVector3 => s.point)
      .reduce(
        (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 =>
          b.y < a.y ? b : a,
      );
}
