import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { coordinatePart } from "./coordinatePart";
import { divideByShares } from "./divideByShares";

/**
 * Divide a value and its rate among coordinates by even parts.
 *
 * Where one meets its range, the others take up the rest. The rate goes in the parts in which
 * the coordinates that still have room share it.
 */
export function divideEvenly(
  rig: IAutoMovieResolvedRig,
  { coordinates }: Pick<IAutoMovieResolvedCoordinateUse, "coordinates">,
  value: number,
  rate: number | null,
): { readonly values: readonly number[]; readonly rates: readonly number[] | null } {
  const parts = Array.from(coordinates, (one: number) =>
    coordinatePart(rig, one, 1 / coordinates.length),
  );
  const values: number[] = divideByShares(parts, value);
  if (rate === null) return { values, rates: null };
  const roomy: readonly boolean[] = parts.map(
    ({ least, most }, part: number): boolean => values[part]! > least && values[part]! < most,
  );
  const some: boolean = roomy.includes(true);
  const among: number = some ? roomy.filter(Boolean).length : parts.length;
  return {
    values,
    rates: roomy.map((room: boolean): number => (room || !some
      ? rate / among
      : 0)),
  };
}
