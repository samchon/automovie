import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameWay } from "./IFrameWay";
import { frameWay } from "./frameWay";
import { piecesDuring } from "./piecesDuring";
import { rootMiddle } from "./rootMiddle";

/**
 * Choose the place in the world from which places are measured when a frame looks at
 * another one, or say what is missing.
 *
 * It is the root of what looks, half way, so a body far from the world's origin has no
 * longer lever than one that stands there.
 *
 * @param leaf The first link that carries what looks, or `undefined` when none does.
 */
export function viewOrigin(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  leaf: IAutoMovieResolvedFrameFixed | undefined,
  interval: IAutoMovieMotionInterval,
): IAutoMovieVector3 | string {
  if (leaf === undefined) return { x: 0, y: 0, z: 0 };
  const way: IFrameWay | string = frameWay(staging, pieces, leaf, interval);
  if (typeof way === "string") return way;
  const body: number | undefined = way.nodes[0]?.body;
  return body === undefined
    ? way.base
    : rootMiddle(staging, piecesDuring(pieces, body, interval), body, interval);
}
