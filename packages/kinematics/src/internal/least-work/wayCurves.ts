import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { fillingCoordinates } from "../tree-sweep/fillingCoordinates";
import type { IFrameWay } from "./IFrameWay";
import { frameLeaves } from "./frameLeaves";
import { frameWay } from "./frameWay";
import { partedOver } from "./partedOver";
import { piecesDuring } from "./piecesDuring";
import { readsMass } from "./readsMass";

/** List the curves that move some frames over an interval, each once, or say why they cannot be told. */
export function wayCurves(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[] | null,
  frames: readonly IAutoMovieResolvedFrame[],
  interval: IAutoMovieMotionInterval,
): readonly (IAutoMovieStagedCurve | null)[] | string {
  const curves: Set<IAutoMovieStagedCurve | null> = new Set();
  const leaves = frames.flatMap((frame) => {
    const weighs: boolean = readsMass(frame);
    return frameLeaves(staging, relations, frame).map((leaf) => ({ leaf, weighs }));
  });
  for (const { leaf, weighs } of leaves) {
    if (weighs && leaf.body >= 0) {
      // What a room holds moves the centre of the mass too.
      const { rig } = staging.bodies[leaf.body]!;
      const own = piecesDuring(pieces, leaf.body, interval);
      if (own)
        for (const coordinate of fillingCoordinates(rig, leaf.link))
          curves.add(own.coordinates[coordinate]!);
    }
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
