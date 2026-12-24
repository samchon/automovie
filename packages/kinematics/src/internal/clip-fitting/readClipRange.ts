import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { readClipRow } from "./readClipRow";

/**
 * The range of a coordinate, narrowed by what another one says about it.
 *
 * @param value The value of another coordinate, or `null` while it is not known. The
 *   range that the rig states for all its values then counts.
 */
export function readClipRange(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
  value: (other: number) => number | null,
): IAutoMovieRigRange {
  const { least, most, by }: IAutoMovieResolvedCoordinate = rig.coordinates[coordinate]!;
  const other: number | null = by && value(by.coordinate);
  if (!by || other === null) return { least, most };
  return {
    least: Math.max(least, readClipRow(by.rows, 3, other, 1)),
    most: Math.min(most, readClipRow(by.rows, 3, other, 2)),
  };
}
