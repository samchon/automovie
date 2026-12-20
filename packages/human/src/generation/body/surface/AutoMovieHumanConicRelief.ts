import type {
  IAutoMovieHumanConicRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanConicReliefList } from "../../../internal/conic/conic-relief/humanConicReliefList";
import { humanConicReliefMirrored } from "../../../internal/conic/conic-relief/humanConicReliefMirrored";
import { humanConicReliefStored } from "../../../internal/conic/conic-relief/humanConicReliefStored";
import { humanConicReliefTwin } from "../../../internal/conic/conic-relief/humanConicReliefTwin";

/**
 * The compact forms a family's relief nets are stored in, and their expansion to the nets the engine reads.
 *
 * A net repeats numbers in two ways the body's symmetry gives. A net of a median part whose window stands about the median plane is its
 * own mirror image: its column `b` equals its column `columns - 1 - b`, the map the engine's uniform cubic gives a window reflected
 * about its middle (`AutoMovieGeometryLoftRelief.height`: control `i` of `n` stands at parameter `i - 1` of `[0, n - 3]`, and the reflection
 * `x -> n - 3 - x` sends it to `n - 1 - i`). And a net fitted on one side of such a part has a twin on the other, the same heights with
 * their columns in the other order. A module stores the half and names the twin; `list` returns the full nets.
 *
 * Every expansion copies stored doubles and computes nothing, so a figure built from the expanded nets is built from the same numbers
 * as one whose module wrote them all out.
 */
export namespace AutoMovieHumanConicRelief {
  /**
   * The full heights of a net that is its own mirror image, from its stored half.
   *
   * @param rows The net's rows.
   * @param columns The net's columns, odd: the middle column is its own image and is stored once.
   * @param half Columns 0 to `(columns - 1) / 2` of every row, row by row.
   * @returns `rows * columns` heights, row by row: each row's stored columns, then the columns before the middle in reverse.
   */
  export function mirrored(
    rows: number,
    columns: number,
    half: readonly number[],
  ): number[] {
    return humanConicReliefMirrored(rows, columns, half);
  }

  /**
   * A net's twin across the median plane: the original's stations, rows, columns and heights with every row's columns in the other
   * order, under the twin's own name, window and directions.
   *
   * @param original The net fitted on one side.
   * @param own The twin's name, phase window and directions.
   */
  export function twin(
    original: IAutoMovieLoftRelief,
    own: Omit<IAutoMovieHumanConicRelief.ITwin, "twin">,
  ): IAutoMovieLoftRelief {
    return humanConicReliefTwin(original, own);
  }

  /**
   * A family's nets from their stored list, in its order: a net written whole or through `mirrored` stands as it is, and a twin is the
   * reflection of the net it names, which must stand before it.
   */
  export function list(
    entries: readonly (
      | IAutoMovieHumanConicRelief.IEntry
      | IAutoMovieHumanConicRelief.ILegacyEntry
    )[],
  ): IAutoMovieLoftRelief[] {
    return humanConicReliefList(entries);
  }

  /** How many heights a net's module stores: its half's for a mirrored net, none for a twin, and all of them for a net written whole. */
  export function stored(relief: IAutoMovieLoftRelief): number {
    return humanConicReliefStored(relief);
  }
}
