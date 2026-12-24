import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { ITrackReader } from "./ITrackReader";
import type { ITrackSpan } from "./ITrackSpan";
import { encloseAlong } from "./encloseAlong";
import { encloseAngle } from "./encloseAngle";
import { encloseLength } from "./encloseLength";
import { encloseSpeed } from "./encloseSpeed";
import { encloseTurn } from "./encloseTurn";
import { encloseTurnComponent } from "./encloseTurnComponent";
import { nearestTurn } from "./nearestTurn";
import { rangeOf } from "./rangeOf";
import { readTurnVector } from "./readTurnVector";
import { turnOtherWay } from "./turnOtherWay";

const AXES = {
  x: { x: 1, y: 0, z: 0 },
  y: { x: 0, y: 1, z: 0 },
  z: { x: 0, y: 0, z: 1 },
} as const;
const TURNS = { turnX: 0, turnY: 1, turnZ: 2 } as const;
const WHOLE: number = 2 * Math.PI;

/**
 * Read a measure of two frames off one span of their track, in metres and degrees.
 *
 * A turn goes on from the span before. The first one takes the turn, or the form of the
 * rotation vector, that lies nearest to what is asked, and without a question the least.
 *
 * @param before The span that ends where this one begins, or `null`.
 * @param near The values that are asked for at the begin, in the unit of the measure.
 */
export function encloseTrack(
  span: ITrackSpan,
  reader: ITrackReader,
  order: 0 | 1 | 2,
  before: IMeasureRange | null,
  near: readonly [number, number] | null,
): IMeasureRange | IMeasureOpen {
  const { DEG2RAD } = AutoMovieGeometryQuaternion;
  const { RAD2DEG } = AutoMovieGeometryRotationOperations;
  const open = (missing: string): IMeasureOpen => ({
    type: "open",
    missing,
    halve: true,
  });
  const asked: readonly [number, number] | null = near &&
    [near[0] * DEG2RAD, near[1] * DEG2RAD];
  if (reader.type === "distance") {
    const found: IEnclosed | null = reader.along
      ? encloseAlong(span, reader.along, order)
      : encloseLength(span, order);
    return found ? rangeOf(found, "proof") : open("direction at distance 0");
  }
  if (reader.type === "speed") {
    const { x, y, z } = reader.want;
    const want: IAutoMovieVector3 = reader.turning
      ? { x: x * DEG2RAD, y: y * DEG2RAD, z: z * DEG2RAD }
      : reader.want;
    return rangeOf(
      encloseSpeed(span, reader.turning, want),
      "proof",
      reader.turning ? RAD2DEG : 1,
    );
  }
  if (reader.type === "angle") {
    const { axisA, axisB, about } = reader;
    if (!about) {
      const found: IEnclosed | null = encloseAngle(span, axisA, axisB, order);
      return found
        ? rangeOf(found, "proof", RAD2DEG)
        : open("the axis about which parallel axes turn");
    }
    const found: IEnclosed | null = encloseTurn(
      span,
      axisA,
      axisB,
      about,
      order,
    );
    if (!found)
      return open("an angle about an axis to which the other one is parallel");
    if (order > 0) return rangeOf(found, "proof", RAD2DEG);
    const begin: number = before
      ? found.first + WHOLE * Math.round((before.last * DEG2RAD - found.first) / WHOLE)
      : asked
        ? nearestTurn(found.first, asked, WHOLE)
        : found.first;
    return rangeOf(found, "proof", RAD2DEG, (begin - found.first) * RAD2DEG);
  }

  const { direction } = reader;
  if (direction === "x" || direction === "y" || direction === "z")
    return rangeOf(encloseAlong(span, AXES[direction], order), "proof");
  const axis = TURNS[direction];
  const vector: Float64Array = before?.state
    ? readTurnVector(span.begin.axes, before.state)
    : firstVector(span, axis, asked);
  const found = encloseTurnComponent(span, axis, vector);
  return found
    ? rangeOf(found, "proof", RAD2DEG, 0, found.vector)
    : open("a turn below a whole one");
}

/** The form of the rotation vector at the begin whose asked component lies nearer to what is asked, the shorter one else. */
function firstVector(
  span: ITrackSpan,
  axis: 0 | 1 | 2,
  asked: readonly [number, number] | null,
): Float64Array {
  const short: Float64Array = readTurnVector(span.begin.axes, null);
  if (!asked) return short;
  const long: Float64Array = turnOtherWay(short);
  const miss = (one: Float64Array): number => Math.max(
    0,
    asked[0] - one[axis]!,
    one[axis]! - asked[1],
  );
  return miss(long) < miss(short) ? long : short;
}
