import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { divideValue } from "../least-work/divideValue";

/**
 * Give each coordinate its part of a total that several share.
 *
 * A share of which only some coordinates state their comfort has no least sum. Its parts are equal,
 * and the admission of the rig names what is missing.
 */
export function divideTotal(
  rig: IAutoMovieResolvedRig,
  { coordinates, shares }: Pick<IAutoMovieResolvedCoordinateUse, "coordinates" | "shares">,
  total: number,
): readonly number[] {
  const divided: ReturnType<typeof divideValue> = divideValue(
    rig,
    { coordinates, shares },
    total,
    null,
  );
  return typeof divided === "string"
    ? Array.from(coordinates, (): number => total / coordinates.length)
    : divided.values;
}
