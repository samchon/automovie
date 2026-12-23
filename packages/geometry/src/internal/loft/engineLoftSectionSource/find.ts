
import { prepareFirstAtOrAfter } from "../../keyframes/keyframeSearch/prepareFirstAtOrAfter";
import type {
  IAutoMovieLoftSectionSourceBinding,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceBinding";

/**
 * Find the original binding of a station.
 *
 * Clipping leaves evaluation unchanged.
 */
export function find(
  rows: readonly IAutoMovieLoftSectionSourceBinding[],
  station: number,
): IAutoMovieLoftSectionSourceBinding | null {
  const row: IAutoMovieLoftSectionSourceBinding | undefined =
    rows[
      prepareFirstAtOrAfter(
        rows.length,
        (index: number): number => rows[index]!.station,
      )(station)
    ];
  return row?.station === station ? row : null;
}
