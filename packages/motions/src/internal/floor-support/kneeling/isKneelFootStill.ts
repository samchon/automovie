import type { IKneelFootKey } from "./IKneelFootKey";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * Whether a foot keeps its floor point from one key to the next.
 * Parameter from: The foot in the first key.
 * Parameter to: The foot in the second key.
 * Returns: Whether the toe joint stays within `STILL` of its place.
 */
export function isKneelFootStill(from: IKneelFootKey, to: IKneelFootKey): boolean {
  return (
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(from.at, to.at),
    ) <= STILL
  );
}

/**
 * How far a toe joint may move between keys and still stand, metres: a
 * staying foot differs by round-off, a step by centimetres.
 */
const STILL: number = 1e-4;
