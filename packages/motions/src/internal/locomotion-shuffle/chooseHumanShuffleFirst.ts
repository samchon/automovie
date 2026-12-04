import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanShuffle } from "../../compose/prepared/IHumanShuffle";

/*
 * The foot that moves first: the foot that is not the pivot, else an airborne
 * entry foot, which lands first, else the old rear foot of a lead change, else
 * the foot farther along the travel, or along the facing in place.
 */
export function chooseHumanShuffleFirst(
  shuffle: Pick<
    IHumanShuffle,
    "entry" | "yaw" | "travel" | "swap" | "pivot" | "airborne"
  >,
  lead: AutoMovieHumanSide,
): AutoMovieHumanSide {
  if (shuffle.pivot !== undefined)
    return shuffle.pivot === "left" ? "right" : "left";
  if (shuffle.airborne !== undefined) return shuffle.airborne;
  if (shuffle.swap) return lead === "left" ? "right" : "left";
  const along: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(shuffle.travel) > 0
      ? shuffle.travel
      : AutoMovieEngineVector3.fromHeading(shuffle.yaw);
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(
      shuffle.entry.right.ankle,
      shuffle.entry.left.ankle,
    ),
    along,
  ) > 0
    ? "right"
    : "left";
}
