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

/** See the round side of a pair from its flat side at a second of a movement in pieces, or say what is missing. */
export function placeRound(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { flat, round }: Pick<IRollingPair, "flat" | "round">,
  second: number,
  side: AutoMovieCompilerSide,
): IPlaceState | string {
  const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  const around: IPlaceState | string = placeFixed(
    staging,
    pieces,
    flat,
    second,
    side,
    seen,
  );
  if (typeof around === "string") return around;
  const there: IPlaceState | string = placeFixed(
    staging,
    pieces,
    round,
    second,
    side,
    seen,
  );
  return typeof there === "string" ? there : placeSeenFrom(around, there);
}
