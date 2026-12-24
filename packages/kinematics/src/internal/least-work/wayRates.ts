import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameRates } from "./IFrameRates";
import type { IFrameWay } from "./IFrameWay";
import { carryRates } from "./carryRates";
import { piecesDuring } from "./piecesDuring";
import { shiftRates } from "./shiftRates";

/**
 * Bound a frame along its way, seen from the link before its number `common`, or say what
 * is missing.
 *
 * @param from Place in the world from which places are measured when the way begins there.
 */
export function wayRates(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  { nodes, base, tail }: IFrameWay,
  common: number,
  from: IAutoMovieVector3,
): IFrameRates | string {
  let rates: IFrameRates = {
    place: new Float64Array(5),
    turn: Float64Array.of(1, 0, 0, 0, 0),
  };
  if (nodes.length === 0)
    return shiftRates(rates, Float64Array.of(AutoMovieGeometryVector3.distance(base, from) + tail, 0, 0, 0, 0));
  for (let index: number = common; index < nodes.length; ++index) {
    const node: IFrameWay.INode = nodes[index]!;
    const next: IFrameRates | string = carryRates(
      staging,
      piecesDuring(pieces, node.body, interval),
      interval,
      rates,
      node,
      index === 0 ? from : null,
    );
    if (typeof next === "string") return next;
    rates = next;
  }
  return shiftRates(rates, Float64Array.of(tail, 0, 0, 0, 0));
}
