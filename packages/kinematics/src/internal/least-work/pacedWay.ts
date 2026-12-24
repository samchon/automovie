import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IBaseTrack } from "./IBaseTrack";
import type { IBaseUse } from "./IBaseUse";
import type { IPacedWay } from "./IPacedWay";
import { easedWay } from "./easedWay";
import { keyedWay } from "./keyedWay";
import { refuseLeastWork } from "./refuseLeastWork";
import { timedWay } from "./timedWay";

/**
 * Lay the keys of one base by its pace.
 *
 * @param from Rate that is there at the first key.
 */
export function pacedWay(track: Pick<IBaseTrack, "kind" | "limits" | "tolerance" | "time">, use: IBaseUse, from: readonly number[]): IAutoMovieStagingResult<IPacedWay> {
  const { name, interval, pace, keys } = use;
  const waits: boolean = keys[0]!.second > interval.start;
  if (waits && keys[0]!.rate?.some((rate: number): boolean => rate !== 0))
    return refuseLeastWork("AutoMovieKinematicsBaseLaying.lay", {
      kind: "conflict",
      value: keys[0]!.rate[0],
      expected: "A first key at the begin of its base, or no rate at it",
      reason: `${name} begins at ${interval.start} s and keeps its first value until its first key at ${keys[0]!.second} s, so it has no rate there.`,
      fix: "Begin the base at its first key, or leave the rate of that key out.",
    });
  const start: readonly number[] = waits ? keys[0]!.value.map((): number => 0) : from;
  if (pace.type === "keyed") return { success: true, value: keyedWay(track.kind, keys, start) };
  if (pace.type === "eased") return easedWay(track.kind, keys, pace, start);
  return timedWay(track, use, pace, start);
}
