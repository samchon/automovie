import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import { SHORTER } from "../least-work/SHORTER";
import { lengthOf } from "../least-work/lengthOf";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { unitVariation } from "../least-work/unitVariation";
import type { RateBound } from "../mass-movement/RateBound";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITraceProof } from "./ITraceProof";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackReader } from "./ITrackReader";
import { PARALLEL } from "./PARALLEL";
import { alongVariation } from "./alongVariation";
import { boundSeen } from "./boundSeen";
import { pointAxis } from "./pointAxis";
import { readAngle } from "./readAngle";

/**
 * Prepare to bound a distance, an angle or a place between two frames by how fast both can move.
 *
 * A component of a rotation vector has no bound at a whole turn. A material point
 * moves along its cord. A speed can have a corner but still has a bound on its change.
 *
 * @param track The two frames of the measure.
 * @returns `null` where nothing bounds the measure.
 */
export function boundTrack(
  context: IMeasureContext,
  reader: ITrackReader,
  track: ITrack,
  interval: IAutoMovieMotionInterval,
): ITraceProof | null {
  if (reader.type === "direction") {
    const { along, direction } = reader;
    if (along !== undefined || (direction !== "x" && direction !== "y" && direction !== "z")) return null;
  }
  const seen: ReturnType<typeof boundSeen> = boundSeen(context, reader.from, reader.to, interval);
  if (seen === null) return null;
  return {
    knots: seen.knots,
    rates: (start, end) => {
      const begin: ITrackEnd | IMeasureOpen = track.read(start, "right");
      if ("type" in begin) return null;
      const rates: RateBound = seen.rates(start, end, lengthOf(begin.place));
      if (rates === null) return null;
      return rates === "shorter" ? SHORTER : boundMeasure(reader, begin, rates, start, end);
    },
  };
}

function boundMeasure(
  reader: ITrackReader,
  begin: ITrackEnd,
  { place, turn }: IFrameRates,
  start: number,
  end: number,
): Float64Array {
  const seconds = end - start;
  const { addScaled, dot, length } = AutoMovieGeometryVector3;
  const { degrees, sin } = AutoMovieGeometryMath;
  if (reader.type === "direction") return place;
  if (reader.type === "speed") {
    // Distance to a fixed wanted velocity changes by at most the change
    // of the velocity. turningOf sums three d x d' terms over two. Each
    // derivative d x d'' has norm bounded by the second rotation rate.
    if (!reader.turning) return firstAlone(place[2]!);
    if (turn[2] === Infinity) return SHORTER;
    return firstAlone((1 + BOUND_ROUNDING) * degrees(1.5 * turn[2]!));
  }
  if (reader.type === "distance") {
    if (reader.along) {
      const share: number = length(reader.along);
      return place.map((rate) => share * rate);
    }
    // The distance changes by the part of the movement along the direction between both.
    const least: number = lengthOf(begin.place) - seconds * place[1]!;
    return least > 0 ? alongVariation(unitVariation(place, least), place) : firstAlone(place[1]!);
  }
  const { axisA, axisB, about } = reader;
  if (turn[1] === Infinity) return SHORTER;
  // No axis moves by more than the frame turns.
  const way: number = seconds * turn[1]!;
  if (about) {
    // The angle is that of the part of the axis square to `about`, brought to unit length.
    const seen = pointAxis(begin.axes, axisB);
    const least: number = length(addScaled(seen, about, -dot(seen, about))) - way;
    if (least <= PARALLEL) return SHORTER;
    const unit: Float64Array = unitVariation(turn, least);
    const rates: Float64Array = alongVariation(unit, unit).map(degrees);
    // The whole turns between two readings follow from the mean of both rates, whose error this third rate bounds.
    // Bound the actual quarter lengths and allow for the rounding of their
    // midpoints. At a distant origin the midpoint can coincide with an end.
    let gap = 0;
    let from = start;
    for (let i = 1; i <= 4; ++i) {
      const to = i === 4 ? end : start + (seconds * i) / 4;
      const width = to - from;
      const rounding = 2 * Number.EPSILON * Math.max(Math.abs(from), Math.abs(to)) + Number.MIN_VALUE;
      gap = Math.max(gap, Math.min(width, width / 2 + rounding));
      from = to;
    }
    return (gap * gap * gap * rates[3]!) / 12 < 180 ? rates : SHORTER;
  }
  const angle: number = readAngle(begin, null, axisA, axisB, 0)!;
  const least: number = angle - way > 0 && angle + way < Math.PI
    ? Math.min(sin(angle - way), sin(angle + way))
    : 0;
  if (least <= PARALLEL) return firstAlone(degrees(turn[1]!));
  // The axis about which one turns from the other is their cross product, brought to unit length. The angle changes
  // by the part of the movement square to that axis and to the moving one.
  return alongVariation(multiplyVariation(unitVariation(turn, least), turn), turn).map(degrees);
}

/** Where a distance or an angle can reach a corner of its own, it still changes no faster than the frames move. */
function firstAlone(rate: number): Float64Array {
  return Float64Array.of(0, rate, Infinity, Infinity, Infinity);
}
