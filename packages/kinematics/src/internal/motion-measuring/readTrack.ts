import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { ITrackBend } from "./ITrackBend";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackReader } from "./ITrackReader";
import { instantRange } from "./instantRange";
import { mixNumbers } from "./mixNumbers";
import { nearestTurn } from "./nearestTurn";
import { readAngle } from "./readAngle";
import { readLength } from "./readLength";
import { readTurn } from "./readTurn";
import { readTurnComponent } from "./readTurnComponent";
import { turningOf } from "./turningOf";

const AXES = {
  x: { x: 1, y: 0, z: 0 },
  y: { x: 0, y: 1, z: 0 },
  z: { x: 0, y: 0, z: 1 },
} as const;
const TURNS = { turnX: 0, turnY: 1, turnZ: 2 } as const;

/**
 * Read a measure of two frames at one second, in metres and degrees.
 *
 * A turn goes on from the reading before: the whole turns are those that bring it nearest to where the
 * rates of both readings lead, so a wheel that turns fast counts right. The first reading takes the
 * turn, or the form of the rotation vector, that lies nearest to what is asked, and without a question
 * the least.
 *
 * @param bend The second rates, for a second rate alone.
 * @param before The reading before, or `null`.
 * @param near The values that are asked for at the begin, in the unit of the measure.
 */
export function readTrack(
  end: ITrackEnd,
  bend: ITrackBend | null,
  second: number,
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
  const readAlong = (direction: IAutoMovieVector3): IMeasureRange =>
    instantRange(
      mixNumbers(
        order === 0 ? end.place : order === 1 ? end.placeRate : bend!.place,
        0,
        direction,
      ),
    );
  if (reader.type === "distance") {
    if (reader.along) return readAlong(reader.along);
    const found: number | null = readLength(end, bend, order);
    return found === null
      ? open("direction at distance 0")
      : instantRange(found);
  }
  if (reader.type === "speed") {
    const { turning, want: { x, y, z } } = reader;
    const speed: Float64Array = turning
      ? turningOf(end).map((one) => one * RAD2DEG)
      : end.placeRate;
    const dx: number = speed[0]! - x;
    const dy: number = speed[1]! - y;
    const dz: number = speed[2]! - z;
    return instantRange(Math.sqrt(dx * dx + dy * dy + dz * dz));
  }
  if (reader.type === "angle") {
    const { axisA, axisB, about } = reader;
    if (!about) {
      const found: number | null = readAngle(end, bend, axisA, axisB, order);
      return found === null
        ? open("the axis about which parallel axes turn")
        : instantRange(found * RAD2DEG);
    }
    const found = readTurn(end, bend, axisA, axisB, about);
    if (found === null)
      return open("an angle about an axis to which the other one is parallel");
    if (order > 0) return instantRange(found[order]! * RAD2DEG);
    const [angle, rate]: readonly [number, number] = [
      found[0] * RAD2DEG,
      found[1] * RAD2DEG,
    ];
    const state: Float64Array = Float64Array.of(second, rate);
    if (before === null)
      return instantRange(
        near === null ? angle : nearestTurn(angle, near, 360),
        state,
      );
    const [from, was]: readonly [number, number] = before.state
      ? [before.state[0]!, before.state[1]!]
      : [second, rate];
    const led: number = before.last + ((was + rate) / 2) * (second - from);
    return instantRange(angle + 360 * Math.round((led - angle) / 360), state);
  }

  const { direction } = reader;
  if (direction === "x" || direction === "y" || direction === "z")
    return readAlong(AXES[direction]);
  return readTurnComponent(
    end,
    TURNS[direction],
    before?.state ?? null,
    near && [near[0] * DEG2RAD, near[1] * DEG2RAD],
    RAD2DEG,
  );
}
