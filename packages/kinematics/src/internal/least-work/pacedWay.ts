import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IBaseKey } from "./IBaseKey";
import type { IBaseTrack } from "./IBaseTrack";
import type { IBaseUse } from "./IBaseUse";
import type { IKeyedCurves } from "./IKeyedCurves";
import type { IPacedWay } from "./IPacedWay";
import { easedWay } from "./easedWay";
import { keyedWay } from "./keyedWay";
import { knotCurve } from "./knotCurve";
import { timedWay } from "./timedWay";

/**
 * Lay the keys of one base by its pace.
 *
 * Keys that their pace cannot join are told, and are joined by cubics that meet every value
 * and every rate that is stated.
 *
 * @param from Rate that is there at the first key.
 * @param findings What is told is added here.
 */
export function pacedWay(
  track: Pick<IBaseTrack, "kind" | "limits" | "tolerance" | "time" | "instants"> & Partial<Pick<IBaseTrack, "name">>,
  use: IBaseUse,
  from: readonly number[],
  findings: StagedFinding[],
  curves?: IKeyedCurves,
): IPacedWay {
  const { name, interval, pace } = use;
  let keys: readonly IBaseKey[] = use.keys;
  if (pace.type === "keyed" && keys[0]!.incoming && keys[0]!.second > interval.start) {
    const { value } = keys[0]!.incoming;
    keys = [{ second: interval.start, value, rate: value.map(() => 0) }, ...keys];
  }
  const waits: boolean = keys[0]!.second > interval.start;
  if (waits && keys[0]!.rate?.some((rate: number): boolean => rate !== 0)) {
    findings.push(stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
      kind: "conflict",
      value: keys[0]!.rate![0],
      expected: "A first key at the begin of its base, or no rate at it",
      reason: `${name} begins at ${interval.start} s and keeps its first value until its first key at ${keys[0]!.second} s, so it has no rate there.`,
      fix: "Begin the base at its first key, or leave the rate of that key out.",
    }));
    keys = [{ ...keys[0]!, rate: null }, ...keys.slice(1)];
  }
  const start: readonly number[] = waits
    ? keys[0]!.value.map((): number => 0)
    : from;
  const paced: IPacedWay | null = pace.type === "keyed"
    ? null
    : pace.type === "eased"
      ? easedWay(track.kind, keys, pace, start, findings)
      : timedWay(track, { name, keys }, pace, start, findings);
  if (paced) return paced;
  const fit: IKeyedCurves.IFit = {
    tolerance: track.tolerance,
    unsupported: (begin, end) => {
      findings.push(stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
        kind: "unsupported",
        value: end - begin,
        expected: "A representable curve within the coordinate tolerance",
        reason: `${name} cannot match its values and rates from ${begin} to ${end} s on this clock.`,
        fix: "Allow more time between the keys.",
      }));
    },
  };
  const write: IKeyedCurves = (id, kind, knots) =>
    curves ? curves(id, kind, knots, fit) : knotCurve(kind, knots, undefined, fit);
  return keyedWay(track.kind, keys, start, write, curves && `${track.name ?? ""}\0${name}\0${track.kind}`);
}
