import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import type { IRollingPair } from "./IRollingPair";
import { placeFixed } from "./placeFixed";

/**
 * See the round side of a pair from its flat side at a second of a movement in pieces, or say what is missing.
 *
 * @reference [R. M. Murray, Z. Li and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2](https://www.cds.caltech.edu/~murray/mlswiki/): relative `SE(3)` pose and spatial velocity composition of two rigid bodies.
 */
export function placeRound(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { flat, round }: Pick<IRollingPair, "flat" | "round">,
  second: number,
  side: AutoMovieCompilerSide,
  pieceIndex?: Parameters<typeof placeFixed>[6],
): IPlaceState | string {
  const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  const around: IPlaceState | string = placeFixed(
    staging,
    pieces,
    flat,
    second,
    side,
    seen,
    pieceIndex,
  );
  if (typeof around === "string") return around;
  const there: IPlaceState | string = placeFixed(
    staging,
    pieces,
    round,
    second,
    side,
    seen,
    pieceIndex,
  );
  return typeof there === "string" ? there : placeSeenFrom(around, there);
}
