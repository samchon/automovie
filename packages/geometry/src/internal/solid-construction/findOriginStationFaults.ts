import type {
  IAutoMovieConstructionOutline,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { contains } from "../curve/engineViewParameter/contains";
import { outsideParameter } from "../curve/engineViewParameter/outsideParameter";
import { prepare } from "../curve/engineViewParameter/prepare";
import { missGeometry } from "../geometry-result/missGeometry";

/**
 * Find the section stations that an origin outline's parameter cannot read.
 *
 * A parameter that is itself invalid has no domain to compare them with.
 */
export function findOriginStationFaults(
  name: string,
  origin: Readonly<Partial<Record<"x" | "y" | "z", IAutoMovieConstructionOutline>>>,
  stations: readonly number[],
): IAutoMovieGeometryError[] {
  return (["x", "y", "z"] as const).flatMap((coordinate) => {
    const parameter = origin[coordinate]?.parameter;
    if (parameter === undefined || !prepare(parameter).success) return [];
    return [...new Set(stations)]
      .filter((station) => !contains(parameter, station))
      .map((station) =>
        missGeometry("measurement", `${name} origin ${coordinate}: ${outsideParameter(parameter, station).message}`, {
          path: `$input.origin.${coordinate}.parameter`,
          value: station,
        }),
      );
  });
}
