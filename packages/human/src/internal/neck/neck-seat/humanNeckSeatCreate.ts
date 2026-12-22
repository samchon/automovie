import {
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieHumanTrunkNeckSeat,
  IAutoMovieResult,
  IAutoMovieViewOutline,
} from "@automovie/interface";

import { HUMAN_TRUNK_NECK_SEAT_STEP } from "../../trunk/trunk-neck-seat/HUMAN_TRUNK_NECK_SEAT_STEP";

/**
 * Read where the neck meets the trunk from the neck's radius and centre curves
 * at a Y station in millimetres.
 */
export function humanNeckSeatCreate(
  controls: IAutoMovieHumanHeadNeckCurves.IOutput,
  station: number,
): IAutoMovieResult<IAutoMovieHumanTrunkNeckSeat.ISeat, IAutoMovieGeometryError, null> {
  const radius = AutoMovieGeometryViewOutline.create(controls.radius);
  if (!radius.success) return radius;
  const centre = AutoMovieGeometryViewOutline.create(controls.centre);
  if (!centre.success) return centre;
  const origin = read(centre.value, station);
  if (!origin.success) return origin;
  const at = read(radius.value, station);
  if (!at.success) return at;
  const near = read(radius.value, station + HUMAN_TRUNK_NECK_SEAT_STEP);
  if (!near.success) return near;
  const far = read(radius.value, station + 2 * HUMAN_TRUNK_NECK_SEAT_STEP);
  if (!far.success) return far;
  const middle: number = origin.value;
  const z0: number = at.value;
  const z1: number = near.value;
  const z2: number = far.value;
  return {
    success: true,
    value: {
      y: station,
      width: z0,
      middle,
      front: [middle + (controls.extents.front * z0) / controls.lateral, station, 0],
      back: [middle - (controls.extents.back * z0) / controls.lateral, station, 0],
      side: [middle, station, z0],
      lateral: {
        y: station,
        z: z0,
        slope: (-3 * z0 + 4 * z1 - z2) / (2 * HUMAN_TRUNK_NECK_SEAT_STEP),
        curvature:
          (z0 - 2 * z1 + z2) /
          (HUMAN_TRUNK_NECK_SEAT_STEP * HUMAN_TRUNK_NECK_SEAT_STEP),
      },
    },
  };
}

/** One curve's value at a station. */
function read(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const outcome = AutoMovieGeometryViewOutlineRead.at(outline, station);
  return outcome.success ? { success: true, value: outcome.value.value } : outcome;
}
