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
import { frameWay } from "./frameWay";
import { indexPiecesByBody } from "./indexPiecesByBody";
import { partedOver } from "./partedOver";
import { piecesDuring } from "./piecesDuring";
import { prepareFrameLeaves } from "./prepareFrameLeaves";
import { readsMass } from "./readsMass";

/**
 * List the curves that move some frames over an interval, each once, or say why they cannot be told.
 *
 * The parts of one time ask one after another, so what does not change between them is worked out once.
 *
 * @param weigh Weighs the links of each rig for whoever asks beside these frames.
 */
export function prepareWayCurves(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  indexed?: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
  weigh?: Parameters<typeof prepareFrameLeaves>[1],
): (
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[] | null,
  interval: IAutoMovieMotionInterval,
) => readonly (IAutoMovieStagedCurve | null)[] | string {
  const listLeaves: ReturnType<typeof prepareFrameLeaves> = prepareFrameLeaves(
    staging,
    weigh,
  );
  const weighing: readonly boolean[] = frames.map(readsMass);
  const byBody: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]> =
    indexed ?? indexPiecesByBody(pieces);
  return (relations, interval) => {
    const curves: Set<IAutoMovieStagedCurve | null> = new Set();
    const leaves = frames.flatMap((frame, number) =>
      listLeaves(relations, frame).map((leaf) => ({
        leaf,
        weighs: weighing[number]!,
      })),
    );
    for (const { leaf, weighs } of leaves) {
      if (weighs && leaf.body >= 0) {
        // What a room holds moves the centre of the mass too.
        const { rig } = staging.bodies[leaf.body]!;
        const own = piecesDuring(pieces, leaf.body, interval, byBody);
        if (own)
          for (const coordinate of fillingCoordinates(rig, leaf.link))
            curves.add(own.coordinates[coordinate]!);
      }
      const way: IFrameWay | string = frameWay(staging, pieces, leaf, interval, byBody);
      if (typeof way === "string") return way;
      for (const { body, link } of way.nodes) {
        const own: IAutoMovieResolvedPieces | undefined = piecesDuring(
          pieces,
          body,
          interval,
          byBody,
        );
        if (own === undefined) continue;
        const off = own.parted?.length
          ? partedOver(own, interval).find((one) => one.link === link)
          : undefined;
        if (off) {
          curves.add(off.place).add(off.attitude);
          // One that comes off inside of the interval follows its joint up to there.
          if (off.place.times[0]! <= interval.start) continue;
        }
        if (link === 0) {
          curves.add(own.place).add(own.attitude);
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
  };
}
