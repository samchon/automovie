import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

import { ballOfSwing } from "../motion-measuring/ballOfSwing";
import type { IPoseProblem } from "./IPoseProblem";
import { coupledFollowers } from "./coupledFollowers";
import { sharedFollowers } from "./sharedFollowers";

/**
 * Bring the unknown coordinates of a body into what its rig admits, in place.
 *
 * Values are cut at their ranges, and a swing beyond the border of its ball goes back toward the
 * pole of that border. Ranges that depend on others are read after those have been cut. What
 * follows another coordinate gets its value last. A pose that is admitted keeps every bit, and
 * so does every known coordinate.
 */
export function settleValues(
  body: IPoseProblem.IBody,
  values: Float64Array,
): void {
  const { rig, columns } = body;
  const cut = (coordinate: number): void => {
    let { least, most } = AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values);
    const bound = body.travel?.get(coordinate);
    if (bound && bound.least <= most && bound.most >= least) {
      least = Math.max(least, bound.least);
      most = Math.min(most, bound.most);
    }
    if (values[coordinate]! < least) values[coordinate] = least;
    else if (values[coordinate]! > most) values[coordinate] = most;
  };
  const dependent: number[] = [];
  columns.forEach((column: number, coordinate: number): void => {
    if (column < 0) return;
    if (AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values).slopes.length > 0)
      dependent.push(coordinate);
    else cut(coordinate);
  });
  columns.forEach((column: number, coordinate: number): void => {
    if (
      rig.coordinates[coordinate]!.motion !== "swing-x" || (column < 0 && columns[coordinate + 1]! < 0)
    )
      return;
    const bounds: AutoMovieGeometryRigRoomOperations.ISwingBounds = {
      x: AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values),
      y: AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate + 1, values),
    };
    const [x, y] = AutoMovieGeometryRigRoomOperations.holdSwing(
      ballOfSwing(rig, coordinate),
      bounds,
      values[coordinate]!,
      values[coordinate + 1]!,
    );
    if (column >= 0) values[coordinate] = x;
    if (columns[coordinate + 1]! >= 0) values[coordinate + 1] = y;
  });
  // A range may depend on a coordinate whose own range depends on a third one.
  for (let pass: number = 0; pass < dependent.length; ++pass)
    dependent.forEach(cut);
  for (const { follower, value } of sharedFollowers(body, values))
    values[follower] =
    value;
  // A follower may lead the next one, so they are read again until none changes.
  for (let pass: number = 0; pass < rig.couplings.length; ++pass) {
    let changed: boolean = false;
    for (const { follower, value } of coupledFollowers(body, values)) {
      if (columns[follower]! < 0 || values[follower] === value) continue;
      values[follower] = value;
      changed = true;
    }
    if (!changed) break;
  }
}
