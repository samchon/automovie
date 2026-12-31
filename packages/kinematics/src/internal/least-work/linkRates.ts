import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { ICurveStretch } from "./ICurveStretch";
import type { IFrameRates } from "./IFrameRates";
import { curveStretch } from "./curveStretch";
import { curveVariation } from "./curveVariation";
import { multiplyVariation } from "./multiplyVariation";
import { shiftRates } from "./shiftRates";
import { turnVariation } from "./turnVariation";

const { hypot } = AutoMovieGeometryMath;
const { length: vectorLength } = AutoMovieGeometryVector3;
const RADIAN: number = Math.PI / 180;

/**
 * Go on from a link to one of its children, or give `null` when a coordinate between them
 * passes a knot.
 *
 * The axes act one after the other. Both parts of a swing are one rotation vector, so
 * their lengths join before the turn is bounded.
 *
 * @param knownRates Optional scratch receiving `[rate, second]` in radians for each
 *   coordinate slot (`2 * (c - link.first)`) so `carrySpin` reuses the same rate bounds.
 */
export function linkRates(
  rates: IFrameRates,
  rig: IAutoMovieResolvedRig,
  number: number,
  pieces: IAutoMovieResolvedPieces | undefined,
  interval: IAutoMovieMotionInterval,
  knownRates?: Float64Array,
): IFrameRates | null {
  const link = rig.links[number]!;
  const { position } = rig.rig.joints![link.joint]!.frame;
  const offsetLen: number = vectorLength(position);
  let result: IFrameRates = offsetLen === 0
    ? rates
    : shiftRates(rates, Float64Array.of(offsetLen, 0, 0, 0, 0));
  let swing1: number = 0;
  let swing2: number = 0;
  let swing3: number = 0;
  for (let c: number = link.first; c < link.first + link.count; ++c) {
    const { motion } = rig.coordinates[c]!;
    const curve = pieces?.coordinates[c] ?? null;
    if (motion === "slide") {
      let row: Float64Array;
      if (curve !== null) {
        const stretch: ICurveStretch | null = curveStretch(curve, interval);
        if (stretch === null) return null;
        row = curveVariation(stretch, true);
      } else {
        const still: number = Math.abs(pieces?.still[c] ?? 0);
        if (still === 0) continue;
        row = Float64Array.of(still, 0, 0, 0, 0);
      }
      result = shiftRates(result, row);
      continue;
    }
    let r1: number = 0;
    let r2: number = 0;
    let r3: number = 0;
    if (curve !== null) {
      const stretch: ICurveStretch | null = curveStretch(curve, interval);
      if (stretch === null) return null;
      const coeff: Float64Array = stretch.coefficients;
      if (coeff[1] !== 0 || coeff[2] !== 0 || coeff[3] !== 0) {
        const row: Float64Array = curveVariation(stretch, false);
        r1 = RADIAN * row[1]!;
        r2 = RADIAN * row[2]!;
        r3 = RADIAN * row[3]!;
      }
    }
    if (knownRates !== undefined) {
      const slot: number = 2 * (c - link.first);
      knownRates[slot] = r1;
      knownRates[slot + 1] = r2;
    }
    if (motion === "swing-x") {
      swing1 = r1;
      swing2 = r2;
      swing3 = r3;
      continue;
    }
    if (motion === "swing-y") {
      r1 = hypot(r1, swing1);
      r2 = hypot(r2, swing2);
      r3 = hypot(r3, swing3);
    }
    if (r1 === 0 && r2 === 0 && r3 === 0) continue;
    result = {
      place: result.place,
      turn: multiplyVariation(
        result.turn,
        turnVariation(Float64Array.of(0, r1, r2, r3, 0)),
      ),
    };
  }
  return result;
}
