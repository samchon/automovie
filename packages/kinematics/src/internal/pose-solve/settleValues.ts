import type { IPoseProblem } from "./IPoseProblem";
import { coordinateRange } from "./coordinateRange";
import { readFollowers } from "./readFollowers";
import { swingBorder } from "./swingBorder";

/**
 * Bring the unknown coordinates of a body into what its rig admits, in place.
 *
 * Values are cut at their ranges, and a swing beyond the border of its ball goes back along
 * its own direction. Ranges that depend on others are read after those have been cut. What
 * follows another coordinate gets its value last. A pose that is admitted keeps every bit.
 */
export function settleValues(body: IPoseProblem.IBody, values: Float64Array): void {
  const { rig, columns } = body;
  const cut = (coordinate: number): void => {
    const { least, most } = coordinateRange(rig, coordinate, values);
    if (values[coordinate]! < least) values[coordinate] = least;
    else if (values[coordinate]! > most) values[coordinate] = most;
  };
  const dependent: number[] = [];
  columns.forEach((column: number, coordinate: number): void => {
    if (column < 0) return;
    if (coordinateRange(rig, coordinate, values).by.length > 0) dependent.push(coordinate);
    else cut(coordinate);
  });
  columns.forEach((column: number, coordinate: number): void => {
    if (rig.coordinates[coordinate]!.motion !== "swing-x" || (column < 0 && columns[coordinate + 1]! < 0)) return;
    const [first, second] = [coordinateRange(rig, coordinate, values), coordinateRange(rig, coordinate + 1, values)];
    const [, , size] = swingBorder([first.least, first.most, second.least, second.most], values[coordinate]!, values[coordinate + 1]!);
    if (size <= 1) return;
    values[coordinate] = values[coordinate]! / size;
    values[coordinate + 1] = values[coordinate + 1]! / size;
  });
  // A range may depend on a coordinate whose own range depends on a third one.
  for (let pass: number = 0; pass < dependent.length; ++pass) dependent.forEach(cut);
  for (const { follower, value } of readFollowers(body, values)) values[follower] = value;
}
