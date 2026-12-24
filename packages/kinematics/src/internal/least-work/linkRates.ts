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

/**
 * Go on from a link to one of its children, or give `null` when a coordinate between them
 * passes a knot.
 *
 * The axes act one after the other. Both parts of a swing are one rotation vector, so
 * their lengths join before the turn is bounded.
 */
export function linkRates(
  rates: IFrameRates,
  rig: IAutoMovieResolvedRig,
  number: number,
  pieces: IAutoMovieResolvedPieces | undefined,
  interval: IAutoMovieMotionInterval,
): IFrameRates | null {
  const link = rig.links[number]!;
  const { position } = rig.rig.joints![link.joint]!.frame;
  let result: IFrameRates = shiftRates(
    rates,
    Float64Array.of(AutoMovieGeometryVector3.length(position), 0, 0, 0, 0),
  );
  let swing: Float64Array = new Float64Array(5);
  for (let c: number = link.first; c < link.first + link.count; ++c) {
    const { motion } = rig.coordinates[c]!;
    const curve = pieces?.coordinates[c] ?? null;
    let row: Float64Array = Float64Array.of(
      Math.abs(pieces?.still[c] ?? 0),
      0,
      0,
      0,
      0,
    );
    if (curve !== null) {
      const stretch: ICurveStretch | null = curveStretch(curve, interval);
      if (stretch === null) return null;
      row = curveVariation(stretch);
    }
    if (motion === "slide") {
      result = shiftRates(result, row);
      continue;
    }
    row = row.map((value: number): number => (value * Math.PI) / 180);
    if (motion === "swing-x") {
      swing = row;
      continue;
    }
    if (motion === "swing-y")
      row = row.map((
      value: number,
      order: number,
    ): number => AutoMovieGeometryMath.hypot(value, swing[order]!));
    result =
      { place: result.place, turn: multiplyVariation(result.turn, turnVariation(row)) };
  }
  return result;
}
