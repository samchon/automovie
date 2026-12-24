import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IFrameWay } from "./IFrameWay";
import { frameLeaves } from "./frameLeaves";
import { frameWay } from "./frameWay";
import { partedOver } from "./partedOver";
import { piecesDuring } from "./piecesDuring";

/** List the curves that move some frames over an interval, each once, or say why they cannot be told. */
export function wayCurves(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[] | null,
  frames: readonly IAutoMovieResolvedFrame[],
  interval: IAutoMovieMotionInterval,
): readonly (IAutoMovieStagedCurve | null)[] | string {
  const curves: Set<IAutoMovieStagedCurve | null> = new Set();
  for (
    const leaf of
    frames.flatMap((frame) => frameLeaves(staging, relations, frame))
  ) {
    const way: IFrameWay | string = frameWay(staging, pieces, leaf, interval);
    if (typeof way === "string") return way;
    for (const { body, link } of way.nodes) {
      const own: IAutoMovieResolvedPieces | undefined = piecesDuring(
        pieces,
        body,
        interval,
      );
      if (own === undefined) continue;
      const off = partedOver(own, interval).find((one) => one.link === link);
      if (link === 0 || off) {
        const { place, attitude } = off ?? own;
        curves.add(place).add(attitude);
        continue;
      }
      const { first, count } = staging.bodies[body]!.rig.links[link]!;
      for (
        let coordinate: number = first;
        coordinate < first + count;
        ++coordinate
      )
        curves.add(own.coordinates[coordinate]!);
    }
  }
  return [...curves];
}
