import type { IAutoMovieRigRange } from "@automovie/interface";

import { readClipRow } from "../clip-fitting/readClipRow";
import type { ICoordinateSpread } from "./ICoordinateSpread";
import type { IRigBox } from "./IRigBox";
import { spreadCoordinates } from "./spreadCoordinates";

/** Share of a value by which a bound may be passed as rounding, and degrees or metres near 0. */
const ROUNDING: number = 1e-9;

/**
 * Tell that no pose of a part of a box is one that the rig can take.
 *
 * A follower keeps its own range, a sum its bounds, a range that another coordinate
 * narrows the widest one that this one allows there, and the swing of a ball its border
 * of four quarter ellipses. A coordinate that is not in the box may have any value of
 * its range.
 */
export function emptyBox(box: IRigBox, from: Float64Array, to: Float64Array): boolean {
  const { rig, coordinates, ranges } = box;
  const { low, high }: ICoordinateSpread = spreadCoordinates(box, from, to);
  const inside: ReadonlySet<number> = new Set(coordinates.counted);
  if (coordinates.rules.some(({ coordinate }) => misses(low[coordinate]!, high[coordinate]!, ranges[coordinate]!))) return true;
  for (const { coordinates: terms, factors, least, most } of coordinates.sums) {
    let [below, above]: [number, number] = [0, 0];
    for (const [term, coordinate] of terms.entries()) {
      const values: IAutoMovieRigRange = valuesOf(coordinate);
      below += factors[term]! * (factors[term]! > 0 ? values.least : values.most);
      above += factors[term]! * (factors[term]! > 0 ? values.most : values.least);
    }
    if (misses(below, above, { least, most })) return true;
  }
  for (const coordinate of coordinates.counted) {
    const { by, motion } = rig.coordinates[coordinate]!;
    if (by !== null) {
      const other: IAutoMovieRigRange = valuesOf(by.coordinate);
      let [least, most]: [number, number] = [Infinity, -Infinity];
      const ends: number[] = [other.least, other.most];
      for (let row: number = 0; row < by.rows.length; row += 3) if (by.rows[row]! > other.least && by.rows[row]! < other.most) ends.push(by.rows[row]!);
      for (const end of ends) {
        least = Math.min(least, readClipRow(by.rows, 3, end, 1));
        most = Math.max(most, readClipRow(by.rows, 3, end, 2));
      }
      if (misses(low[coordinate]!, high[coordinate]!, { least, most })) return true;
    }
    if (motion === "swing-x" && swing(coordinate) + swing(coordinate + 1) > 1 + ROUNDING) return true;
  }
  return false;

  function valuesOf(coordinate: number): IAutoMovieRigRange {
    return inside.has(coordinate) ? { least: low[coordinate]!, most: high[coordinate]! } : ranges[coordinate]!;
  }

  /** The least square of a swing in units of the bound on its side. */
  function swing(coordinate: number): number {
    const nearest: number = low[coordinate]! > 0 ? low[coordinate]! : high[coordinate]! < 0 ? high[coordinate]! : 0;
    const { least, most } = rig.coordinates[coordinate]!;
    return nearest === 0 ? 0 : (nearest / (nearest > 0 ? most : least)) ** 2;
  }

  function misses(below: number, above: number, { least, most }: IAutoMovieRigRange): boolean {
    return below > most + ROUNDING * (1 + Math.abs(most)) || above < least - ROUNDING * (1 + Math.abs(least));
  }
}
