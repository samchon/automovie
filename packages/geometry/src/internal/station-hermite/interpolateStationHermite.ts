
import { interpolateStationHermiteComponent } from "./interpolateStationHermiteComponent";
import type { IAutoMovieStationHermite } from "../../geometry/curve/IAutoMovieStationHermite";

/** Interpolated array between two layer ends at the given weights. */
export function interpolateStationHermite(
  a: IAutoMovieStationHermite.IEnd,
  b: IAutoMovieStationHermite.IEnd,
  w: readonly number[],
): number[] {
  return a.value.map((_: number, k: number): number =>
    interpolateStationHermiteComponent(a, b, w, k),
  );
}
