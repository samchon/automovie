import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import type { ILinkRates } from "./ILinkRates";

const RADIAN: number = Math.PI / 180;

/**
 * Bound the change of the turning velocity of a child by that of its parent.
 *
 * An axis that is carried at a turning speed `w` and turns at a rate `a` adds at most `w a`
 * and its own change. Both parts of a swing are one rotation vector. The axis of such a turn
 * moves itself, which adds at most `a² / 2`: the turning velocity is the mean of the rate as
 * seen from each part of the turn, and a part `s` of the way turns at `s a` at most.
 */
export function carrySpin(
  { spin, turn }: ILinkRates,
  rig: IAutoMovieResolvedRig,
  number: number,
  pieces: IAutoMovieResolvedPieces,
  interval: IAutoMovieMotionInterval,
  knownRates?: Float64Array,
): number {
  const { first, count } = rig.links[number]!;
  let speed: number = turn[1]!;
  let change: number = spin;
  let swingRate: number = 0;
  let swingSecond: number = 0;
  for (let c: number = first; c < first + count; ++c) {
    const { motion } = rig.coordinates[c]!;
    if (motion === "slide") continue;
    let rate: number;
    let second: number;
    if (knownRates !== undefined) {
      const slot: number = 2 * (c - first);
      rate = knownRates[slot]!;
      second = knownRates[slot + 1]!;
    } else {
      const curve = pieces.coordinates[c] ?? null;
      const stretch = curve && curveStretch(curve, interval);
      const row: Float64Array | null = stretch && curveVariation(stretch, false);
      rate = row ? RADIAN * row[1]! : 0;
      second = row ? RADIAN * row[2]! : 0;
    }
    if (motion === "swing-x") {
      swingRate = rate;
      swingSecond = second;
      continue;
    }
    if (motion === "swing-y") {
      rate = Math.sqrt(rate * rate + swingRate * swingRate);
      second =
        Math.sqrt(second * second + swingSecond * swingSecond) +
        (rate * rate) / 2;
    }
    if (rate === 0 && second === 0) continue;
    change += speed * rate + second;
    speed += rate;
  }
  return change;
}
